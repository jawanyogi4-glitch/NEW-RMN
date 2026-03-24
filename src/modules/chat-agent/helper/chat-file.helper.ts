import { AttachmentFile } from './chat-attachment.helper';

export interface ParsedFileContent {
  file: File;
  filename: string;
  mimetype: string;
}

export const parseFileMessageContent = (content: string): ParsedFileContent => {
  try {
    const fileContent = JSON.parse(content);
    const encoding = fileContent.encoding || (fileContent.base64 ? 'base64' : 'text');
    const filename = fileContent.filename || fileContent.name || 'unknown_file';
    const mimetype = fileContent.mimetype || fileContent.type || 'application/octet-stream';

    let file: File;
    if ((encoding === 'base64' || fileContent.base64) && fileContent.base64) {
      const binaryString = atob(fileContent.base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      file = new File([bytes], filename, { type: mimetype });
    } else {
      throw new Error('Unsupported file encoding');
    }

    return { file, filename, mimetype };
  } catch (error) {
    throw new Error(`Failed to parse file content: ${error}`);
  }
};

export const convertFileToBase64 = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

export const prepareFileForRequest = async (attachment: AttachmentFile) => {
  const base64 = await convertFileToBase64(attachment.file);
  return {
    filename: attachment.name,
    mimetype: attachment.file.type,
    base64,
    encoding: 'base64' as const,
  };
};
