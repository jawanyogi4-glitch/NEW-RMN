import React, { memo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import MarkdownComponent from '@/components/markdown-v2/markdown.component';
import { ChartRendererComponent } from '@/components/markdown-v2/chart-renderer.component';
import { ImageGrid } from '@/components/markdown-v2/image-grid.component';
import { TableRenderer } from '@/components/markdown-v2/table-renderer.component';
import { ChatStreamingHelper, StreamingMessage } from '../../helper/chat-streaming.helper';
import { ChatAgentRole } from '../../helper/chat-agent-helper';
import SystemMessageLoader from '../system-message-loader/system-message-loader.component';
import styles from './streaming-message.module.scss';

interface StreamingMessageProps {
  message: StreamingMessage;
  isLast?: boolean;
}

interface ChatMessageContent {
  type: 'text' | 'chart' | 'table' | 'image';
  content: string;
  messageId: string;
}

interface ChartInfo {
  src: string;
}

export const extractChartInfo = (content: string): ChartInfo | null => {
  // Updated regex to handle both self-closing and regular tags
  const chartRegex = /<chart[^>]*src="([^"]*)"[^>]*(?:\/>|>)/;
  const match = content.match(chartRegex);

  if (match) {
    return {
      src: match[1],
    };
  }
  return null;
};

interface TableInfo {
  src: string;
}

export const extractTableInfo = (content: string): TableInfo | null => {
  // Updated regex to handle both self-closing and regular tags
  const tableRegex = /<table[^>]*src="([^"]*)"[^>]*(?:\/>|>)/;
  const match = content.match(tableRegex);

  if (match) {
    return {
      src: match[1],
    };
  }
  return null;
};

// Helper function to remove scratchpad tags from content
export const removeScratchpadTags = (content: string): string => {
  if (!content) return content;

  // First, remove complete <scratchpad>...</scratchpad> blocks
  let cleaned = content.replace(/<scratchpad>[\s\S]*?<\/scratchpad>/gi, '');

  // Then, handle incomplete scratchpad tags during streaming
  // Use a buffer approach: collect characters starting with '<' until whitespace or '>'
  // and check if it's a scratchpad tag (complete or partial)
  const scratchpadTag = 'scratchpad';
  let result = '';
  let i = 0;

  while (i < cleaned.length) {
    if (cleaned[i] === '<') {
      // Start collecting the tag name
      let tagBuffer = '<';
      let j = i + 1;
      let foundClosingBracket = false;

      // Collect characters until we hit whitespace, '>', or end of string
      while (j < cleaned.length && !/\s/.test(cleaned[j])) {
        if (cleaned[j] === '>') {
          foundClosingBracket = true;
          tagBuffer += cleaned[j];
          j++;
          break;
        }
        tagBuffer += cleaned[j];
        j++;
      }

      // Check if this is a scratchpad tag (complete or partial)
      const tagName = tagBuffer
        .substring(1, foundClosingBracket ? tagBuffer.length - 1 : tagBuffer.length)
        .toLowerCase();
      const isAtEnd = j >= cleaned.length; // Check if we're at the end of the string (streaming scenario)

      // Check if it's a scratchpad tag:
      // - Complete match: tagName === 'scratchpad' (remove regardless of position)
      // - Partial match at end: 'scratchpad' starts with tagName AND we're at the end (streaming)
      //   Use minimum length of 3 ('scr') to catch partial tags during streaming
      const isCompleteMatch = tagName === scratchpadTag;
      const isPartialMatchAtEnd = isAtEnd && tagName.length >= 3 && scratchpadTag.startsWith(tagName);

      if (isCompleteMatch || isPartialMatchAtEnd) {
        // It's a scratchpad tag - skip everything from '<' to the end of the string
        // (since we're in streaming mode and don't have the closing tag yet)
        break;
      } else {
        // Not a scratchpad tag - keep it
        result += tagBuffer;
        i = j;
        continue;
      }
    } else {
      result += cleaned[i];
      i++;
    }
  }

  // Collapse multiple consecutive spaces into single space
  // Collapse multiple consecutive newlines into single newline
  // Preserve the distinction between spaces and newlines
  // result = result
  //   .replace(/[ \t]+/g, ' ') // Collapse spaces and tabs
  //   .replace(/\n\s*\n/g, '\n') // Collapse multiple newlines with optional spaces between
  //   .trim();

  return result;
};

// Helper function to parse content for different content types
const parseMessageContent = (content: string, messageId: string): ChatMessageContent[] => {
  if (!content) return [];

  // Remove scratchpad tags before parsing
  content = removeScratchpadTags(content);
  if (!content) return [];

  const contents: ChatMessageContent[] = [];
  let currentIndex = 0;

  // More precise regex patterns that handle filenames with hyphens and other characters
  const chartRegex = /<chart\s+src="([^"]+\.json)"(?:\s*\/>|>[^<]*<\/chart>)/g;
  const tableRegex = /<table\s+src="([^"]+\.json)"(?:\s*\/>|>[^<]*<\/table>)/g;
  const imageRegex = /<image\s+src="([^"]+)"(?:\s*\/>|>[^<]*<\/image>)/g;

  // Get all matches and their positions
  const matches: Array<{
    type: 'chart' | 'table' | 'image';
    match: RegExpExecArray;
  }> = [];

  // Find all matches in order
  let match;
  while ((match = chartRegex.exec(content)) !== null) {
    matches.push({ type: 'chart', match });
  }
  while ((match = tableRegex.exec(content)) !== null) {
    matches.push({ type: 'table', match });
  }
  while ((match = imageRegex.exec(content)) !== null) {
    matches.push({ type: 'image', match });
  }

  // Sort matches by their position in the content
  matches.sort((a, b) => a.match.index - b.match.index);

  // If no matches, return the entire content as text
  if (matches.length === 0) {
    return [
      {
        type: 'text',
        content: content,
        messageId,
      },
    ];
  }

  // Keep track of rendered sources during streaming
  const renderedChartSources = new Set<string>();
  const renderedTableSources = new Set<string>();

  // Process each match in order
  for (let i = 0; i < matches.length; i++) {
    const { type, match } = matches[i];
    const matchStart = match.index;
    const matchEnd = matchStart + match[0].length;

    // Add text content before this match if it exists
    if (matchStart > currentIndex) {
      const textContent = content.slice(currentIndex, matchStart);
      if (textContent.trim()) {
        contents.push({
          type: 'text',
          content: textContent,
          messageId,
        });
      }
    }

    if (type === 'chart') {
      const chartInfo = extractChartInfo(match[0]);
      if (chartInfo) {
        // Only render if we haven't seen this source before
        if (!renderedChartSources.has(chartInfo.src)) {
          renderedChartSources.add(chartInfo.src);
          contents.push({
            type: 'chart',
            content: chartInfo.src,
            messageId,
          });
        }
        currentIndex = matchEnd;
      }
    } else if (type === 'table') {
      const tableInfo = extractTableInfo(match[0]);
      if (tableInfo) {
        // Only render if we haven't seen this source before
        if (!renderedTableSources.has(tableInfo.src)) {
          renderedTableSources.add(tableInfo.src);
          contents.push({
            type: 'table',
            content: tableInfo.src,
            messageId,
          });
        }
        currentIndex = matchEnd;
      }
    } else if (type === 'image') {
      const src = match[1];
      contents.push({
        type: 'image',
        content: src,
        messageId,
      });
      currentIndex = matchEnd;
    }
  }

  // Add remaining text content after the last match
  if (currentIndex < content.length) {
    const textContent = content.slice(currentIndex);
    if (textContent.trim()) {
      contents.push({
        type: 'text',
        content: textContent,
        messageId,
      });
    }
  }

  return contents;
};

// Chart Component with API data fetching
const ChartRenderer: React.FC<{ src: string }> = ({ src }) => {
  return (
    <div className={styles.chartContainer}>
      <div className={styles.chartContent}>
        <div className={styles.chartWrapper}>
          <ChartRendererComponent src={src} responsive={true} />
        </div>
      </div>
    </div>
  );
};

const StreamingMessageComponent: React.FC<StreamingMessageProps> = memo(({ message, isLast = false }) => {
  const isUser = message.role === ChatAgentRole.USER;
  const isStreaming = message.isStreaming;

  // Check if content is only a processing placeholder (e.g., "Working on it...")
  const isOnlyPlaceholder = isStreaming && ChatStreamingHelper.isProcessingPlaceholder(message.content);

  // Strip processing placeholder from content when actual content arrives
  const displayContent = ChatStreamingHelper.stripProcessingPlaceholder(message.content);

  // Parse content for different types
  const contentParts = parseMessageContent(displayContent, message.id);

  return (
    <div
      key={message.id}
      className={`${styles.message} ${isUser ? styles.user_message : styles.assistant_message} ${
        isLast ? styles.last_message : ''
      }`}
    >
      <div className={styles.message_content}>
        <div className={styles.message_text}>
          {isUser ? (
            <Typography variant="body-regular" color={carterColors['brand-700']}>
              {removeScratchpadTags(message.content)}
            </Typography>
          ) : (
            <div className={styles.content_container}>
              {isOnlyPlaceholder ? (
                <span className={styles.placeholder_with_loader}>
                  <SystemMessageLoader inline />
                  <Typography variant="body-regular" color={carterColors['text-600']}>
                    {message.content}
                  </Typography>
                </span>
              ) : (
                <>
                  {contentParts.map((part, index) => {
                    if (part.type === 'text') {
                      return (
                        <MarkdownComponent key={`text-${index}`} context="chat">
                          {part.content}
                        </MarkdownComponent>
                      );
                    } else if (part.type === 'chart') {
                      return <ChartRenderer key={`chart-${index}`} src={part.content} />;
                    } else if (part.type === 'table') {
                      return <TableRenderer styles={styles} key={`table-${index}`} src={part.content} />;
                    } else if (part.type === 'image') {
                      return (
                        <div key={`image-${index}`} className={styles.imageContainer}>
                          <ImageGrid images={[part.content]} maxImages={1} />
                        </div>
                      );
                    }
                    return null;
                  })}
                  {isStreaming && <SystemMessageLoader inline />}
                </>
              )}
            </div>
          )}
        </div>
        <div className={styles.message_header}>
          <Typography variant="caption-regular" color={carterColors['text-400']}>
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
            {isStreaming && (
              <span className={styles.streaming_indicator} aria-label="message streaming">
                <Typography variant="caption-regular" color={carterColors['text-400']}>
                  • Generating...
                </Typography>
              </span>
            )}
          </Typography>
        </div>
      </div>
    </div>
  );
});

StreamingMessageComponent.displayName = 'StreamingMessage';

export default StreamingMessageComponent;
