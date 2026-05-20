// Updated getMediaFileValidations to handle multiple files
export const getMediaFileValidations = (
  selectedFile: File | File[],
  validations: { maxFileSize?: number; acceptedExtensions?: string[] },
) => {
  const { maxFileSize, acceptedExtensions } = validations;
  const files = Array.isArray(selectedFile) ? selectedFile : [selectedFile];
  const failedFiles: { file: File; reason: string; isRequired: boolean }[] = [];

  files.forEach(file => {
    // File size validation
    if (maxFileSize) {
      const fileSizeKiloBytes = file.size / 1024;
      if (fileSizeKiloBytes > maxFileSize) {
        failedFiles.push({
          file,
          reason: `File "${file.name}" is too large. Should be less than ${Math.round(maxFileSize / 1024)} MB.`,
          isRequired: true,
        });
      }
    }

    // File extension validation
    if (acceptedExtensions) {
      const fileExtension = getFileExtension(file.name);
      if (!acceptedExtensions.includes(fileExtension as string)) {
        failedFiles.push({
          file,
          reason: `File "${file.name}" type not accepted. Should be one of: ${acceptedExtensions.join(', ')}.`,
          isRequired: false,
        });
      }
    }
  });

  if (failedFiles.length === 0) {
    return undefined;
  }

  const requiredFailures = failedFiles.filter(f => f.isRequired);
  const optionalFailures = failedFiles.filter(f => !f.isRequired);

  if (requiredFailures.length > 0) {
    return {
      title: 'File Validation Failed',
      message: requiredFailures.map(f => f.reason).join('\n'),
      isRequired: true,
      failedFiles: requiredFailures.map(f => f.file.name),
    };
  }

  if (optionalFailures.length > 0) {
    return {
      title: 'File Type Mismatch',
      message: `${optionalFailures.map(f => f.reason).join('\n')} Are you sure you want to continue?`,
      isRequired: false,
      failedFiles: optionalFailures.map(f => f.file.name),
    };
  }

  return undefined;
};

// Updated validateImageFromPicker to handle multiple images
export const validateImageFromPicker = async (
  images: File | File[],
  validations: ImageValidators = {},
): Promise<boolean | { file: File; isValid: boolean }[]> => {
  const { adSize } = validations;
  let { aspectRatio } = validations;

  if (adSize) {
    const [width, height] = adSize.toLowerCase().split('x');
    aspectRatio = (Number(width) / Number(height)).toFixed(2);
  }

  const files = Array.isArray(images) ? images : [images];
  const validationPromises = files.map(file => validateSingleImage(file, aspectRatio));

  if (Array.isArray(images)) {
    // Return detailed results for multiple images
    const results = await Promise.all(validationPromises);
    return files.map((file, index) => ({
      file,
      isValid: results[index],
    }));
  } else {
    // Return boolean for single image (backward compatibility)
    return await validationPromises[0];
  }
};

// Helper function to validate a single image
const validateSingleImage = (image: File, aspectRatio?: string): Promise<boolean> => {
  return new Promise(resolve => {
    if (!aspectRatio) {
      resolve(true);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(image);

    img.onload = function (this: any) {
      const { width, height } = this;
      const selectedAspectRatio = (Number(width) / Number(height)).toFixed(2);
      URL.revokeObjectURL(objectUrl); // Clean up object URL
      resolve(aspectRatio === selectedAspectRatio);
    };

    img.onerror = function () {
      URL.revokeObjectURL(objectUrl); // Clean up object URL
      resolve(false);
    };

    img.src = objectUrl;
  });
};

// Utility function to get file extension (assumed to exist)
const getFileExtension = (filename: string): string => {
  return filename.slice(((filename.lastIndexOf('.') - 1) >>> 0) + 2).toLowerCase();
};

// Keep existing functions unchanged for backward compatibility
export const mediaSizeFromBytes = (bytes: number, decimals = 2) => {
  if (!+bytes) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

export const parseFileName = (fileURLString: string = '') => {
  const url = new URL(fileURLString);
  let fileName = url.pathname.substring(1);
  if (fileName) {
    if (fileName.includes('Cohort/')) {
      fileName = fileName.replace('Cohort/', '');
    } else if (fileName.includes('IO/')) {
      fileName = fileName.replace('IO/', '');
    } else if (fileName.includes('AdItemTargeting/')) {
      fileName = fileName.replace('AdItemTargeting/', '');
    }
    const timeStampRegex = /-(\d{14})(\.[^.]+)$/;
    const match = fileName.match(timeStampRegex);
    if (match) {
      fileName = fileName.replace(timeStampRegex, '$2');
    }
    return decodeURI(fileName);
  }
  if (fileURLString.includes('?')) {
    fileURLString = fileURLString.split('?')[0];
  }

  const urlParts = fileURLString.split('/');
  const lastPart = urlParts[urlParts.length - 1];

  const dotIndex = lastPart.lastIndexOf('.');
  const filename = dotIndex !== -1 ? lastPart.slice(0, dotIndex) : lastPart;
  const extension = dotIndex !== -1 ? lastPart.slice(dotIndex + 1) : '';

  const decodedFileName = decodeURI(filename);

  return extension ? `${decodedFileName}.${extension}` : decodedFileName;
};

// Type definitions (add these to your types file)
interface ImageValidators {
  adSize?: string;
  aspectRatio?: string;
}

/**
 * Reads width/height from the local file. Prefer over probing the post-upload CDN URL, which can fail
 * for some PNGs/signed URLs (CORS, decode, or Image onerror).
 */
export async function readImageDimensionsFromFile(
  file: File,
): Promise<{ width: number; height: number } | null> {
  if (!file.type.startsWith('image/')) {
    return null;
  }
  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      const w = bitmap.width;
      const h = bitmap.height;
      bitmap.close();
      if (w > 0 && h > 0) {
        return { width: w, height: h };
      }
    }
  } catch {
    // fall through
  }
  try {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('load'));
      img.src = objectUrl;
    });
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    URL.revokeObjectURL(objectUrl);
    if (w > 0 && h > 0) {
      return { width: w, height: h };
    }
  } catch {
    // ignore
  }
  return null;
}
