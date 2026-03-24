import logger from '@/common/logger';
import { showLoader, showMessage } from '@/redux/actions';
import { TMediaType } from '@/index';
import { getAppBaseUrl } from '@/common/helpers';
import { HttpService } from '../network/http.service';

const httpService = new HttpService({ baseUrl: `${getAppBaseUrl()}/api/media` });

export default class MediaService {
  async uploadMedia(mediaFile: any, fileName?: string): Promise<TMediaType> {
    try {
      const formData = new FormData();
      formData.append('file', mediaFile, fileName);
      const response = await httpService.post('/media/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async deleteMediaFileById(fileUrl: string) {
    try {
      const response = await httpService.delete(`/media?fileUrl=${encodeURIComponent(fileUrl)}`);
      return response;
    } catch (error: any) {
      logger.error(error);
      showMessage(`unable to delete media file: ${error.data?.message || error?.message || error?.errorMessage}`);
      throw error;
    }
  }

  async getMediaMetadata(mediaFileURL: string): Promise<any> {
    try {
      let response = await httpService.get(`/media/metadata?url=${encodeURIComponent(mediaFileURL)}`);
      if (typeof response === 'string') {
        response = response.slice(1, response.length - 1);
        response = response.split(',');
        response = response.reduce((acc: any, curr: any) => {
          const [key, value] = curr.split('=');
          return {
            ...acc,
            [key.trim()]: value.trim(),
          };
        }, {} as any);
      }
      return response;
    } catch (error: any) {
      showMessage(`Unable to get metadata ${error?.message || error?.errorMessage}`);
      throw error;
    }
  }

  async getImageDimensionFromURL(mediaFileURL: string): Promise<any> {
    try {
      const response = await new Promise(resolve => {
        const img = new Image();
        img.onload = function (this: any) {
          const { naturalWidth: width, naturalHeight: height } = this;
          resolve({ width, height });
        };
        img.src = mediaFileURL;
      });
      return response;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getVideoDurationFromURL(medialFileUrl: string): Promise<any> {
    try {
      showLoader(true);
      const response = await new Promise(resolve => {
        let video = document.createElement('video');
        video.preload = 'metadata';

        video.onloadedmetadata = function (this: any) {
          const { duration } = this;
          resolve({ duration: Math.round(duration) });
        };
        video.src = medialFileUrl;
      });
      return response;
    } catch (error) {
      logger.error(error);
      return undefined;
    } finally {
      showLoader(false);
    }
  }
}
