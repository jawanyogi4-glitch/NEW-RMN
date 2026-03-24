export interface AttachmentFile {
  id: string;
  file: File;
  name: string;
  type: 'image' | 'csv' | 'xlsx';
  previewUrl?: string;
  size: number;
}

export class ChatAttachmentHelper {
  static readonly ALLOWED_EXTENSIONS = {
    image: ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'],
    csv: ['text/csv', 'application/vnd.ms-excel'],
    xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
  };

  static readonly MAX_FILE_SIZE = 10 * 1024 * 1024;

  static isValidFileType(file: File): boolean {
    const allAllowedTypes = [
      ...this.ALLOWED_EXTENSIONS.image,
      // ...this.ALLOWED_EXTENSIONS.csv,
      // ...this.ALLOWED_EXTENSIONS.xlsx,
    ];
    return allAllowedTypes.includes(file.type);
  }

  static isValidFileSize(file: File): boolean {
    return file.size <= this.MAX_FILE_SIZE;
  }

  static getFileType(file: File): 'image' | 'csv' | 'xlsx' | null {
    if (this.ALLOWED_EXTENSIONS.image.includes(file.type)) {
      return 'image';
    }
    if (this.ALLOWED_EXTENSIONS.csv.includes(file.type)) {
      return 'csv';
    }
    if (this.ALLOWED_EXTENSIONS.xlsx.includes(file.type)) {
      return 'xlsx';
    }
    return null;
  }

  static async createAttachmentFile(file: File): Promise<AttachmentFile | null> {
    if (!this.isValidFileType(file)) {
      throw new Error('Invalid file type. Only images, CSV, and XLSX files are allowed.');
    }

    if (!this.isValidFileSize(file)) {
      throw new Error('File size exceeds 10MB limit.');
    }

    const fileType = this.getFileType(file);
    if (!fileType) {
      throw new Error('Unable to determine file type.');
    }

    const attachment: AttachmentFile = {
      id: `${Date.now()}-${file.name}`,
      file,
      name: file.name,
      type: fileType,
      size: file.size,
    };

    if (fileType === 'image') {
      attachment.previewUrl = await this.createImagePreview(file);
    }

    return attachment;
  }

  static async createImagePreview(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => {
        if (e.target?.result) {
          resolve(e.target.result as string);
        } else {
          reject(new Error('Failed to create preview'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  }

  static getAcceptString(): string {
    return [
      ...this.ALLOWED_EXTENSIONS.image,
      // ...this.ALLOWED_EXTENSIONS.csv,
      // ...this.ALLOWED_EXTENSIONS.xlsx
    ].join(',');
  }
}
