import { AgentErrorType } from './chat-agent-helper';

export interface StreamChunk {
  done: boolean;
  chunk?: {
    event: string;
    messageId?: string;
    message?: any;
    content?: any;
    title?: string;
    id?: string;
    type?: string;
    nestingLevel?: number;
    error?: {
      timestamp: string;
      message: string;
      status: number;
    };
    agent?: string;
    timestamp?: string;
    status?: string;
  };
  thread_id?: string;
}

export interface StreamingMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  format?: 'text' | 'markdown' | 'file';
  isStreaming?: boolean;
  isComplete?: boolean;
  streamingElements?: Array<{
    id: string;
    type: 'chart' | 'table' | 'image';
    src?: string;
    position: number;
  }>;
  hasAgentError?: boolean;
  agentError?: AgentErrorType;
}

export interface StreamingState {
  messages: StreamingMessage[];
  currentStreamingMessageId: string | null;
  isStreaming: boolean;
  isProcessing: boolean; // Track when API is processing before streaming starts
  threadId: string | null;
  threadTitle: string | null;
}

export class ChatStreamingHelper {
  /**
   * Parse SSE chunk data
   */
  static parseStreamChunk(chunk: string): StreamChunk | null {
    try {
      // Remove 'data: ' prefix if present
      const cleanChunk = chunk.replace(/^data:\s*/, '').trim();
      if (!cleanChunk || cleanChunk === '[DONE]') return null;

      return JSON.parse(cleanChunk) as StreamChunk;
    } catch (error) {
      console.error('Error parsing stream chunk:', error);
      return null;
    }
  }

  /**
   * Create a readable stream from fetch response
   */
  static createStreamReader(response: Response): ReadableStreamDefaultReader<Uint8Array> {
    if (!response.body) {
      throw new Error('Response body is null');
    }
    return response.body.getReader();
  }

  /**
   * Process streaming response and call callbacks for different events
   */
  static async processStream(
    reader: ReadableStreamDefaultReader<Uint8Array>,
    callbacks: {
      onUserMessage?: (message: any) => void;
      onAssistantMessageStart?: (messageId: string) => void;
      onToken?: (messageId: string, token: string) => void;
      onElement?: (
        messageId: string,
        elementData: { id: string; type: 'chart' | 'table' | 'image'; src?: string },
      ) => void;
      onTitleUpdate?: (title: string) => void;
      onHeartbeat?: (messageId: string, status: string) => void;
      onAgentError?: (
        messageId: string,
        error: { timestamp: string; message: string; status: number; agent?: string },
      ) => void;
      onComplete?: () => void;
      onError?: (error: Error) => void;
    },
  ): Promise<void> {
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          callbacks.onComplete?.();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          if (!line.trim()) continue;

          const chunk = this.parseStreamChunk(line);
          if (!chunk) continue;

          // Handle the stream event first, even if done is true
          this.handleStreamEvent(chunk, callbacks);

          if (chunk.done) {
            callbacks.onComplete?.();
            return;
          }
        }
      }
    } catch (error) {
      callbacks.onError?.(error as Error);
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * Handle different stream event types
   */
  private static handleStreamEvent(
    chunk: StreamChunk,
    callbacks: {
      onUserMessage?: (message: any) => void;
      onAssistantMessageStart?: (messageId: string) => void;
      onToken?: (messageId: string, token: string) => void;
      onElement?: (
        messageId: string,
        elementData: { id: string; type: 'chart' | 'table' | 'image'; src?: string },
      ) => void;
      onTitleUpdate?: (title: string) => void;
      onHeartbeat?: (messageId: string, status: string) => void;
      onAgentError?: (
        messageId: string,
        error: { timestamp: string; message: string; status: number; agent?: string },
      ) => void;
      onComplete?: () => void;
      onError?: (error: Error) => void;
    },
  ): void {
    if (!chunk.chunk) return;

    const { event, messageId, message, content, title, id, type, error, timestamp, agent, status } = chunk.chunk;

    switch (event) {
      case 'userMessageCreated':
        if (message) {
          callbacks.onUserMessage?.(message);
        }
        break;

      case 'heartbeat':
        if (messageId && status) {
          callbacks.onHeartbeat?.(messageId, status);
        }
        break;

      case 'chatToken':
        if (messageId && content?.text) {
          callbacks.onToken?.(messageId, content.text);
        }
        break;

      case 'titleUpdate':
        if (title) {
          callbacks.onTitleUpdate?.(title);
        }
        break;

      case 'chatElementStart':
        if (messageId && id && type && (type === 'chart' || type === 'table' || type === 'image')) {
          const elementData: { id: string; type: 'chart' | 'table' | 'image'; src?: string } = {
            id: id,
            type: type as 'chart' | 'table' | 'image',
          };

          // Extract src from content if available
          if (content?.src) {
            elementData.src = content.src;
          }

          callbacks.onElement?.(messageId, elementData);
        }
        break;

      case 'chatElementEnd':
        // Handle end of elements if needed for future features
        break;

      case 'agentError':
        if (messageId && error) {
          callbacks.onAgentError?.(messageId, {
            timestamp: timestamp || error.timestamp,
            message: error.message,
            status: error.status,
            agent: agent,
          });
        }
        break;

      default:
        // Handle unknown events gracefully
        break;
    }
  }

  /**
   * Create initial streaming message for assistant response
   */
  static createStreamingMessage(messageId: string): StreamingMessage {
    return {
      id: messageId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      isStreaming: true,
      isComplete: false,
      streamingElements: [],
    };
  }

  /**
   * Update streaming message with new token
   */
  static appendTokenToMessage(message: StreamingMessage, token: string): StreamingMessage {
    return {
      ...message,
      content: message.content + token,
    };
  }

  /**
   * Add chart/table/image element to streaming message
   */
  static addElementToMessage(
    message: StreamingMessage,
    elementData: { id: string; type: 'chart' | 'table' | 'image'; src?: string },
  ): StreamingMessage {
    const elements = message.streamingElements || [];
    const position = message.content.length; // Current position in content

    return {
      ...message,
      streamingElements: [
        ...elements,
        {
          ...elementData,
          position,
        },
      ],
    };
  }

  /**
   * Reconstruct final content with chart/table/image tags based on streaming elements
   */
  static reconstructContentWithElements(message: StreamingMessage): string {
    if (!message.streamingElements || message.streamingElements.length === 0) {
      return message.content;
    }

    // Create a map of positions to elements
    const elementsByPosition = new Map();
    message.streamingElements.forEach(element => {
      if (!elementsByPosition.has(element.position)) {
        elementsByPosition.set(element.position, []);
      }
      elementsByPosition.get(element.position).push(element);
    });

    // Sort positions to process in order
    const sortedPositions = Array.from(elementsByPosition.keys()).sort((a, b) => a - b);

    let finalContent = '';
    let lastPosition = 0;

    for (const position of sortedPositions) {
      // Add text content up to this position
      finalContent += message.content.slice(lastPosition, position);

      // Add elements at this position
      const elements = elementsByPosition.get(position);
      for (const element of elements) {
        if (element.type === 'chart' && element.src) {
          finalContent += `\n<chart src="${element.src}"></chart>\n`;
        } else if (element.type === 'table' && element.src) {
          finalContent += `\n<table src="${element.src}"></table>\n`;
        } else if (element.type === 'image' && element.src) {
          finalContent += `\n<image src="${element.src}"></image>\n`;
        }
      }

      lastPosition = position;
    }

    // Add remaining text content
    finalContent += message.content.slice(lastPosition);

    return finalContent;
  }

  /**
   * Mark streaming message as complete and finalize content with elements
   */
  static completeStreamingMessage(message: StreamingMessage): StreamingMessage {
    const finalContent = this.reconstructContentWithElements(message);

    return {
      ...message,
      content: finalContent,
      isStreaming: false,
      isComplete: true,
      streamingElements: undefined, // Remove temporary elements data
    };
  }

  /**
   * Convert regular message to streaming message format
   */
  static convertToStreamingMessage(message: any): StreamingMessage {
    return {
      id: message.id,
      role: message.role,
      content: message.content,
      createdAt: message.createdAt,
      format: message.format || 'text',
      isStreaming: false,
      isComplete: true,
    };
  }

  /**
   * Mark streaming message with agent error
   */
  static markMessageWithAgentError(
    message: StreamingMessage,
    error: { timestamp: string; message: string; status: number; agent?: string },
  ): StreamingMessage {
    return {
      ...message,
      hasAgentError: true,
      agentError: error,
      isStreaming: false,
      isComplete: false, // Mark as incomplete due to error
    };
  }

  /**
   * Create an error message for display
   */
  static createAgentErrorMessage(
    messageId: string,
    error: { timestamp: string; message: string; status: number; agent?: string },
  ): StreamingMessage {
    return {
      id: messageId,
      role: 'assistant',
      content: `**Agent Error**: ${error.message}`,
      createdAt: error.timestamp,
      isStreaming: false,
      isComplete: false,
      hasAgentError: true,
      agentError: error,
    };
  }

  private static readonly PROCESSING_PLACEHOLDERS = [
    /^Working./i,
    /^Working on it\.{0,3}/i,
    /^Processing\.{0,3}/i,
    /^Thinking\.{0,3}/i,
    /^Please wait\.{0,3}/i,
  ];

  static isProcessingPlaceholder(content: string): boolean {
    const trimmed = content.trim();
    return this.PROCESSING_PLACEHOLDERS.some(pattern => {
      const match = pattern.exec(trimmed);
      return match?.[0] === trimmed;
    });
  }

  static stripProcessingPlaceholder(content: string): string {
    if (!content) return content;

    let result = content;
    for (const pattern of this.PROCESSING_PLACEHOLDERS) {
      result = result.replace(pattern, '');
    }
    return result.trimStart();
  }
}
