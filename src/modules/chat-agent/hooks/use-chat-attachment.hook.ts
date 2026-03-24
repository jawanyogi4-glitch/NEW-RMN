import { useState, useCallback, ChangeEvent } from 'react';
import logger from '@/common/logger';
import { ChatAttachmentHelper, AttachmentFile } from '../helper/chat-attachment.helper';

interface UseChatAttachmentReturn {
  attachments: AttachmentFile[];
  handleFileSelect: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;
  isProcessing: boolean;
  error: string | null;
}

export const useChatAttachment = (): UseChatAttachmentReturn => {
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    setError(null);

    try {
      const newAttachments: AttachmentFile[] = [];

      for (const file of Array.from(files)) {
        try {
          const attachmentFile = await ChatAttachmentHelper.createAttachmentFile(file);
          if (attachmentFile) {
            newAttachments.push(attachmentFile);
          }
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Failed to process file';
          setError(errorMessage);
          logger.error(`File processing error for ${file.name}:`, err);
        }
      }

      if (newAttachments.length > 0) {
        setAttachments(prev => [...prev, ...newAttachments]);
      }
    } finally {
      setIsProcessing(false);
      event.target.value = '';
    }
  }, []);

  const removeAttachment = useCallback((id: string) => {
    setAttachments(prev => {
      const attachment = prev.find(a => a.id === id);
      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
      }
      return prev.filter(a => a.id !== id);
    });
    setError(null);
  }, []);

  const clearAttachments = useCallback(() => {
    attachments.forEach(attachment => {
      if (attachment.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
      }
    });
    setAttachments([]);
    setError(null);
  }, [attachments]);

  return {
    attachments,
    handleFileSelect,
    removeAttachment,
    clearAttachments,
    isProcessing,
    error,
  };
};
