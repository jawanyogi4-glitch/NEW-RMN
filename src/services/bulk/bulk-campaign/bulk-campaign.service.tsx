import { FetchResult } from '@apollo/client';
import {
  BackgroundJobByIdDocument,
  BackgroundJobByIdQuery,
  BackgroundJobByIdQueryVariables,
  BulkRequestByIdDocument,
  BulkRequestByIdQuery,
  BulkRequestByIdQueryVariables,
  BulkRequestCampaignDocument,
  BulkRequestCampaignQuery,
  BulkRequestCampaignQueryVariables,
  BulkRequestCampaignUpdateDocument,
  BulkRequestCampaignUpdateQuery,
  BulkRequestCampaignUpdateQueryVariables,
  BulkRequestDocument,
  BulkRequestErrorDocument,
  BulkRequestErrorQuery,
  BulkRequestErrorQueryVariables,
  BulkRequestQuery,
  BulkRequestQueryVariables,
  CancelBackgroundJobByIdDocument,
  CancelBackgroundJobByIdMutation,
  CancelBackgroundJobByIdMutationVariables,
  ExportBulkRequestErrorsDocument,
  ExportBulkRequestErrorsMutation,
  ExportBulkRequestErrorsMutationVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '@/services/network/graphql.service';
import { HttpService } from '@/services/network/http.service';
import { getAppBaseUrl } from '@/common/helpers';
import { TBulkCampaignType } from '@/types/campaign';

const httpService = new HttpService({ baseUrl: `${getAppBaseUrl()}/api/media` });

export default class BulkCampaignService {
  async backgroundJobById(
    variables: BackgroundJobByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<BackgroundJobByIdQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: BackgroundJobByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching background job');
      logger.error(err);
      throw err;
    }
  }

  async CancelBackgroundJobById(
    variables: CancelBackgroundJobByIdMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<CancelBackgroundJobByIdMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CancelBackgroundJobByIdDocument,
        variables,
        context,
      });
      return response;
    } catch (error) {
      logger.error('Error while canceling background job');
      logger.error(error);
      throw error;
    }
  }

  async downloadBulkCampaignTemplate() {
    try {
      const response = await httpService.get('/v1/campaigns/bulk/template');
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async downloadBulkCampaignUpdateTemplate() {
    try {
      const response = await httpService.get('/v1/campaigns/bulk/template/update');
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async uploadBulkCampaignTemplate(
    file: any,
    config: { onUploadProgress: any; silent: boolean },
    signal: AbortSignal,
  ): Promise<TBulkCampaignType> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await httpService.post('/v1/campaigns/bulk/campaigns', formData, {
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

  async uploadBulkCampaignUpdateTemplate(
    file: any,
    config: { onUploadProgress: any; silent: boolean },
    signal: AbortSignal,
  ): Promise<TBulkCampaignType> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await httpService.put('/v1/campaigns/bulk/campaigns', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: config.onUploadProgress,
        silent: config.silent,
        signal: signal,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async bulkRequest(variables: BulkRequestQueryVariables, context?: AdvanceApolloContext): Promise<BulkRequestQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: BulkRequestDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching bulk campaign request');
      logger.error(err);
      throw err;
    }
  }

  async bulkRequestById(
    variables: BulkRequestByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<BulkRequestByIdQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: BulkRequestByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching bulk request details');
      logger.error(err);
      throw err;
    }
  }

  async bulkRequestCampaigns(
    variables: BulkRequestCampaignQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<BulkRequestCampaignQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: BulkRequestCampaignDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching bulk campaign request');
      logger.error(err);
      throw err;
    }
  }

  async bulkRequestError(
    variables: BulkRequestErrorQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<BulkRequestErrorQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: BulkRequestErrorDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching bulk request error list');
      logger.error(err);
      throw err;
    }
  }

  async bulkRequestCampaignUpdate(
    variables: BulkRequestCampaignUpdateQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<BulkRequestCampaignUpdateQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: BulkRequestCampaignUpdateDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching bulk request campaign update list');
      logger.error(err);
      throw err;
    }
  }

  async exportBulkRequestErrors(
    variables: ExportBulkRequestErrorsMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<ExportBulkRequestErrorsMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ExportBulkRequestErrorsDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error Exporting File', error);
      return undefined;
    }
  }
}
