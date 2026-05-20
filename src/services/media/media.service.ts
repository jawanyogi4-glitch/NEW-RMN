import {
  GetPresignedUrlForUploadDocument,
  GetPresignedUrlForUploadQuery,
  GetPresignedUrlForUploadQueryVariables,
} from 'types';
import logger from '@/common/logger';
import { showLoader, showMessage } from '@/redux/actions';
import { AdvanceApolloContext, TMediaType } from '@/index';
import { getAppBaseUrl } from '@/common/helpers';
import { HttpService } from '../network/http.service';
import GRAPHQL_CLIENT from '../network/graphql.service';

type VideoMetadataFromUrl = {
  width: number;
  height: number;
  aspectRatio: string;
  durationSeconds?: number;
};

type AudioMetadataFromUrl = {
  durationSeconds: number;
};

type MediaUrlVisualDisplayMetaBase = {
  fileName: string;
  width: number | null;
  height: number | null;
  aspectRatio?: string;
  durationSeconds?: number;
};

export type MediaUrlDisplayMeta =
  | {
      kind: 'audio';
      fileName: string;
      durationSeconds: number | null;
    }
  | ({ kind: 'image' } & MediaUrlVisualDisplayMetaBase)
  | ({ kind: 'video' } & MediaUrlVisualDisplayMetaBase)
  | ({ kind: 'unknown' } & MediaUrlVisualDisplayMetaBase);

const httpService = new HttpService({ baseUrl: `${getAppBaseUrl()}/api/media` });

export default class MediaService {
  // --- Upload ---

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

  async getPresignedUrlForUpload(
    variables: GetPresignedUrlForUploadQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetPresignedUrlForUploadQuery | undefined | null> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetPresignedUrlForUploadDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
    }
  }

  async uploadMediaViaPresignedUrl(mediaFile: File, fileName?: string): Promise<TMediaType> {
    try {
      const resolvedName = fileName ?? mediaFile.name;
      const fileSize = mediaFile.size;

      showLoader(true);

      const data = await this.getPresignedUrlForUpload(
        {
          key: resolvedName,
          headers: { fileSize: Number(fileSize) },
        },
        { silent: true },
      );

      const info = data?.getPresignedUrlForUpload;
      const presignedUrl = info?.presignedUrl;
      const selfSignedUrl = info?.selfSignedUrl ?? '';

      if (!presignedUrl) {
        throw new Error('Failed to get presigned URL for upload');
      }

      const requiredHeaders = info?.requiredHeaders;
      const headers: Record<string, string> =
        requiredHeaders && typeof requiredHeaders === 'object' && !Array.isArray(requiredHeaders)
          ? { ...(requiredHeaders as Record<string, string>) }
          : {};

      const putResponse = await fetch(presignedUrl, {
        method: 'PUT',
        body: mediaFile,
        headers,
        credentials: 'omit',
      });

      if (!putResponse.ok) {
        const detail = await putResponse.text().catch(() => '');
        throw new Error(`Presigned upload failed: ${putResponse.status}${detail || ''}`);
      }

      return {
        fileName: resolvedName ?? '',
        fileSize,
        contentType: mediaFile.type,
        downloadUrl: selfSignedUrl,
        signedUrl: selfSignedUrl,
      };
    } catch (error) {
      logger.error(error);
      throw error;
    } finally {
      showLoader(false);
    }
  }

  // --- Metadata (API / by asset type) ---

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

  /**
   * Same response shape as {@link getMediaMetadata} but does not toast and returns null on failure
   * (e.g. for lightweight UI like image preview banners).
   */
  async peekMediaMetadata(mediaFileURL: string): Promise<any | null> {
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
    } catch {
      return null;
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

  async getVideoMetadataFromUrl(url: string, signal?: AbortSignal | null): Promise<VideoMetadataFromUrl | null> {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed) return Promise.resolve(null);

    return new Promise(resolve => {
      if (signal?.aborted) {
        resolve(null);
        return;
      }

      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.preload = 'metadata';

      let settled = false;

      const finish = () => {
        signal?.removeEventListener('abort', onAbort);
        video.removeEventListener('loadedmetadata', onLoadedMetadata);
        video.removeEventListener('error', onError);
        video.removeAttribute('src');
        video.load();
      };

      const settle = (result: VideoMetadataFromUrl | null) => {
        if (settled) return;
        settled = true;
        finish();
        resolve(result);
      };

      const onAbort = () => {
        settle(null);
      };

      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
      }

      const onLoadedMetadata = () => {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) {
          settle(null);
          return;
        }
        const aspectRatio = this.aspectRatioLabelFromDimensions(w, h);
        if (!aspectRatio) {
          settle(null);
          return;
        }
        const durationSeconds =
          Number.isFinite(video.duration) && video.duration > 0 && !Number.isNaN(video.duration)
            ? Number(Number(video.duration).toFixed(0))
            : undefined;
        settle({ width: w, height: h, aspectRatio, durationSeconds });
      };

      const onError = () => {
        settle(null);
      };

      video.addEventListener('loadedmetadata', onLoadedMetadata);
      video.addEventListener('error', onError);
      video.src = trimmed;
    });
  }

  async getAudioMetadataFromUrl(url: string, signal?: AbortSignal | null): Promise<AudioMetadataFromUrl | null> {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed) return Promise.resolve(null);

    return new Promise(resolve => {
      if (signal?.aborted) {
        resolve(null);
        return;
      }

      const audio = document.createElement('audio');
      audio.crossOrigin = 'anonymous';
      audio.preload = 'metadata';

      let settled = false;

      const finish = () => {
        signal?.removeEventListener('abort', onAbort);
        audio.removeEventListener('loadedmetadata', onLoadedMetadata);
        audio.removeEventListener('error', onError);
        audio.removeAttribute('src');
        audio.load();
      };

      const settle = (result: AudioMetadataFromUrl | null) => {
        if (settled) return;
        settled = true;
        finish();
        resolve(result);
      };

      const onAbort = () => {
        settle(null);
      };

      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
      }

      const onLoadedMetadata = () => {
        const durationSeconds =
          Number.isFinite(audio.duration) && audio.duration > 0 && !Number.isNaN(audio.duration)
            ? audio.duration
            : undefined;
        if (durationSeconds === undefined) {
          settle(null);
          return;
        }
        settle({ durationSeconds });
      };

      const onError = () => {
        settle(null);
      };

      audio.addEventListener('loadedmetadata', onLoadedMetadata);
      audio.addEventListener('error', onError);
      audio.src = trimmed;
    });
  }

  /** Resolves file name plus type-specific display fields (duration for audio; dimensions for image/video). */
  async getMediaUrlDisplayMeta(url: string): Promise<MediaUrlDisplayMeta> {
    const fileName = this.fileNameFromAssetUrl(url);
    const looksAudio = /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|mpga)(\?|$)/i.test(url);
    const looksVideo = /\.(mp4|webm|mov|avi)(\?|$)/i.test(url);

    const metaFromVideo = (vd: VideoMetadataFromUrl | null): Extract<MediaUrlDisplayMeta, { kind: 'video' }> | null => {
      if (!vd || vd.width <= 0 || vd.height <= 0) return null;
      const base: Extract<MediaUrlDisplayMeta, { kind: 'video' }> = {
        kind: 'video',
        fileName,
        width: vd.width,
        height: vd.height,
        aspectRatio: vd.aspectRatio,
      };
      if (vd.durationSeconds != null && Number.isFinite(vd.durationSeconds)) {
        return { ...base, durationSeconds: vd.durationSeconds };
      }
      return base;
    };

    try {
      if (looksAudio) {
        const audioMeta = await this.getAudioMetadataFromUrl(url);
        return {
          kind: 'audio',
          fileName,
          durationSeconds: audioMeta?.durationSeconds ?? null,
        };
      }

      if (looksVideo) {
        const fromExt = metaFromVideo(await this.getVideoMetadataFromUrl(url));
        if (fromExt) return fromExt;
      }

      const dims = await this.getImageDimensionFromURL(url);
      const w = typeof dims?.width === 'number' ? dims.width : Number(dims?.width);
      const h = typeof dims?.height === 'number' ? dims.height : Number(dims?.height);
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        return {
          kind: 'image',
          fileName,
          width: w,
          height: h,
          aspectRatio: this.aspectRatioLabelFromDimensions(w, h) ?? undefined,
        };
      }
    } catch {
      return { kind: 'unknown', fileName, width: null, height: null };
    }
    return { kind: 'unknown', fileName, width: null, height: null };
  }

  // --- Metadata helpers (labels / display) ---

  aspectRatioLabelFromDimensions(width: number, height: number): string | null {
    if (!width || !height) return null;
    const g = this.gcd(width, height);
    return `${Math.round(width / g)}:${Math.round(height / g)}`;
  }

  fileNameFromAssetUrl(url: string): string {
    const trimmed = url.trim();
    try {
      const { pathname } = new URL(trimmed);
      const last = pathname.split('/').filter(Boolean).pop() ?? '';
      const decoded = decodeURIComponent(last);
      return decoded || trimmed;
    } catch {
      const q = trimmed.indexOf('?');
      const base = q >= 0 ? trimmed.slice(0, q) : trimmed;
      const last = base.split('/').pop() ?? '';
      try {
        return decodeURIComponent(last) || trimmed;
      } catch {
        return last || trimmed;
      }
    }
  }

  formatDimensions(width: number | null, height: number | null): string | null {
    if (width == null || height == null || !Number.isFinite(width) || !Number.isFinite(height)) return null;
    return `${Math.round(width)}x${Math.round(height)}`;
  }

  // --- Deletion ---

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

  private gcd(a: number, b: number): number {
    return b === 0 ? a : this.gcd(b, a % b);
  }

  private static getVideoDimensionsFromURL(url: string): Promise<{ width: number; height: number } | null> {
    return new Promise(resolve => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.addEventListener('loadedmetadata', () => {
        resolve({
          width: video.videoWidth,
          height: video.videoHeight,
        });
      });
      video.addEventListener('error', () => resolve(null));
      video.src = url;
    });
  }
}
