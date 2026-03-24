import { KeyboardEvent, useState, useRef, useEffect } from 'react';
import { carterColors, Chip } from 'shyftlabs-dsl';
import { CircularProgress, Menu, MenuItem } from '@/lib/material-ui';
import { ArrowRight, Paperclip } from '@/lib/icons';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { useChatAttachment } from '@/modules/chat-agent/hooks/use-chat-attachment.hook';
import { ChatAttachmentHelper, AttachmentFile } from '@/modules/chat-agent/helper/chat-attachment.helper';
import AttachmentPreview from './attachment-preview.component';
import styles from './chat-panel-input.module.scss';

interface ChatPanelInputProps {
  onSendMessage: (message: string, attachments?: AttachmentFile[]) => void;
  loading?: boolean;
}

const ChatPanelInput: React.FC<ChatPanelInputProps> = props => {
  const { loading, onSendMessage } = props;
  const [input, setInput] = useState<string>('');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { chatContext, removeChatContext } = useChatAgent();
  const { attachments, handleFileSelect, removeAttachment, clearAttachments, isProcessing } = useChatAttachment();
  const hasContext = !!chatContext?.id;

  const handleSend = () => {
    if (loading || isProcessing) return;
    const trimmed = input.trim();
    if (!trimmed && attachments.length === 0) return;
    onSendMessage(trimmed, attachments);
    setInput('');
    clearAttachments();
  };

  const handleAttachmentClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleAttachFile = () => {
    handleMenuClose();
    fileInputRef.current?.click();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-resize textarea based on content
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(textarea.scrollHeight, 110);
      textarea.style.height = `${newHeight}px`;
    }
  }, [input]);

  return (
    <div className={styles.container} data-loading={loading}>
      {hasContext && (
        <Chip
          label={chatContext?.name}
          className={styles.context_chip}
          onRemove={removeChatContext}
          data-loading={loading}
        />
      )}
      {attachments.length > 0 && (
        <div className={styles.attachments_container}>
          {attachments.map(attachment => (
            <AttachmentPreview
              key={attachment.id}
              attachment={attachment}
              onRemove={() => removeAttachment(attachment.id)}
              disabled={loading || isProcessing}
            />
          ))}
        </div>
      )}
      <div className={styles.input_wrapper}>
        <textarea
          ref={textareaRef}
          id="carter-ai-input"
          placeholder="Ask your question ?"
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className={styles.input}
          value={input}
          rows={1}
          disabled={loading || isProcessing}
        />
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.attachment_button}
            onClick={handleAttachmentClick}
            disabled={loading || isProcessing}
            aria-label="Attach file"
          >
            <Paperclip size={20} />
          </button>
          <button
            type="button"
            className={styles.button}
            data-valid={!!(input.trim() || attachments.length > 0)}
            onClick={handleSend}
            disabled={(!input.trim() && attachments.length === 0) || loading || isProcessing}
          >
            {loading ? (
              <CircularProgress size={20} style={{ color: carterColors.white }} />
            ) : (
              <ArrowRight size={20} color={carterColors.white} />
            )}
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={ChatAttachmentHelper.getAcceptString()}
        onChange={handleFileSelect}
        multiple
        style={{ display: 'none' }}
      />

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem onClick={handleAttachFile}>Upload a file</MenuItem>
      </Menu>
    </div>
  );
};

export default ChatPanelInput;
