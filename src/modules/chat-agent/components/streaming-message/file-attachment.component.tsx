import { useMemo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { FileIcon } from '@/lib/icons';
import { parseFileMessageContent } from '@/modules/chat-agent/helper/chat-file.helper';
import { ChatAgentRole } from '@/modules/chat-agent/helper/chat-agent-helper';
import styles from './file-attachment.module.scss';

interface FileAttachmentProps {
  messageContent: string;
  role?: ChatAgentRole;
  onClick?: (file: File, filename: string) => void;
}

const FileAttachment: React.FC<FileAttachmentProps> = ({ messageContent, role = ChatAgentRole.USER, onClick }) => {
  const fileData = useMemo(() => {
    try {
      return parseFileMessageContent(messageContent);
    } catch (error) {
      console.error('Error parsing file content:', error);
      return null;
    }
  }, [messageContent]);

  if (!fileData) return null;

  const { file, filename } = fileData;
  const isImage = file.type.startsWith('image/');

  return (
    <div
      className={`${styles.file_attachment} ${role === ChatAgentRole.USER ? styles.user_file : styles.assistant_file}`}
      onClick={() => onClick?.(file, filename)}
      title={filename}
    >
      {isImage ? (
        <div className={styles.image_preview}>
          <img src={URL.createObjectURL(file)} alt={filename} />
        </div>
      ) : (
        <div className={styles.file_icon_container}>
          <FileIcon size={24} />
        </div>
      )}
      <div className={styles.file_info}>
        <Typography variant="caption-regular" color={carterColors['grey-900']}>
          {filename}
        </Typography>
      </div>
    </div>
  );
};

export default FileAttachment;
