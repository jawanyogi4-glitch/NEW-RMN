import { FetchResult } from '@apollo/client';
import {
  DeleteMediaCatalogByIdDocument,
  DeleteMediaCatalogByIdMutation,
  DeleteMediaCatalogByIdMutationVariables,
  MediaCatalogByIdDocument,
  MediaCatalogByIdQuery,
  MediaCatalogByIdQueryVariables,
  MediaCatalogDocument,
  MediaCatalogQueryVariables,
  MediaCatalogResponse,
  UpdateMediaCatalogNameByIdDocument,
  UpdateMediaCatalogNameByIdMutation,
  UpdateMediaCatalogNameByIdMutationVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext, TMediaType } from '@/index';
import GRAPHQL_CLIENT from '@/services/network/graphql.service';
import { HttpService } from '@/services/network/http.service';
import { getAppBaseUrl } from '@/common/helpers';

const httpService = new HttpService({ baseUrl: `${getAppBaseUrl()}/api/media` });

export default class MediaLibraryService {
  async getMediaCatalog(
    variables: MediaCatalogQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<MediaCatalogResponse> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: MediaCatalogDocument,
        variables,
        context,
      });
      return response.data.mediaCatalog;
    } catch (err) {
      logger.error('Error while media catalog');
      logger.error(err);
      throw err;
    }
  }

  async getMediaCatalogById(
    variables: MediaCatalogByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<MediaCatalogByIdQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: MediaCatalogByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching media catalog');
      logger.error(err);
      throw err;
    }
  }
  async createMediaCatalog(
    advertiserId: string,
    file: any,
    config: { onUploadProgress: any; silent: boolean },
    signal: AbortSignal,
  ): Promise<TMediaType> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('advertiserId', advertiserId);
      const response = await httpService.post('/media/multi/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: config.onUploadProgress, // Pass progress callback
        silent: config.silent,
        signal: signal, // Pass abort signal
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async updateMediaCatalogName(
    variables: UpdateMediaCatalogNameByIdMutationVariables,
  ): Promise<FetchResult<UpdateMediaCatalogNameByIdMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateMediaCatalogNameByIdDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while updating template');
      logger.error(error);
      throw error;
    }
  }

  async deleteMediaCatalog(
    variables: DeleteMediaCatalogByIdMutationVariables,
  ): Promise<FetchResult<DeleteMediaCatalogByIdMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: DeleteMediaCatalogByIdDocument,
        variables,
      });
      return response;
    } catch (err) {
      logger.error('Error while deleting template');
      logger.error(err);
      return undefined;
    }
  }
}
