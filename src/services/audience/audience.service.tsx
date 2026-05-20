import { FetchResult } from '@apollo/client';
import {
  AudienceTargetKeyValuesByIdDocument,
  AudienceTargetKeyValuesByIdQuery,
  AudienceTargetKeyValuesByIdQueryVariables,
  AudienceTargetKeyValuesDocument,
  AudienceTargetKeyValuesInput,
  AudienceTargetKeyValuesQuery,
  AudienceTargetKeyValuesQueryVariables,
  AudienceTargetKeywordsDocument,
  AudienceTargetKeywordsQuery,
  AudienceTargetKeywordsQueryVariables,
  CohortByIdDocument,
  CohortByIdQuery,
  CohortByIdQueryVariables,
  CohortsDocument,
  CohortsQuery,
  CohortsQueryVariables,
  CreateAudienceTargetKeyValuesDocument,
  CreateAudienceTargetKeyValuesMutation,
  DeleteAudienceTargetKeyValuesByIdDocument,
  DeleteAudienceTargetKeyValuesByIdMutation,
  DeleteAudienceTargetKeyValuesByIdMutationVariables,
  UpdateAudienceTargetKeyValuesDocument,
  UpdateAudienceTargetKeyValuesMutation,
  CreateCohortDocument,
  CreateCohortMutation,
  CreateCohortMutationVariables,
  UpdateCohortDocument,
  UpdateCohortMutation,
  UpdateCohortMutationVariables,
  DeleteCohortByIdDocument,
  DeleteCohortByIdMutation,
  UpdateCohortStatusDocument,
  UpdateCohortStatusMutation,
  UpdateCohortStatusMutationVariables,
  UpdateAudienceTargetKeyValuesStatusMutationVariables,
  UpdateAudienceTargetKeyValuesStatusMutation,
  UpdateAudienceTargetKeyValuesStatusDocument,
  DeleteUploadedCohortFileMutationVariables,
  DeleteUploadedCohortFileMutation,
  DeleteUploadedCohortFileDocument,
  GenerateCohortFilePreSignedUrlMutationVariables,
  GenerateCohortFilePreSignedUrlMutation,
  GenerateCohortFilePreSignedUrlDocument,
  GetCohortFileMetadataQueryVariables,
  GetCohortFileMetadataQuery,
  GetCohortFileMetadataDocument,
  OffsiteCohortsQueryVariables,
  OffsiteCohortsDocument,
  OffsiteCohortsQuery,
  OffsiteCohortByIdQueryVariables,
  OffsiteCohortByIdDocument,
  OffsiteCohortByIdQuery,
  UpdateOffsiteCohortStatusMutationVariables,
  UpdateOffsiteCohortStatusMutation,
  UpdateOffsiteCohortStatusDocument,
  UpdateOffsiteCohortMutationVariables,
  UpdateOffsiteCohortMutation,
  UpdateOffsiteCohortDocument,
  CreateOffsiteCohortMutationVariables,
  CreateOffsiteCohortMutation,
  CreateOffsiteCohortDocument,
  GetAudienceMatchDocument,
  GetAudienceMatchQuery,
  OffsiteAudienceMatchInput,
} from 'types';
import { getCookie } from 'cookies-next';
import logger from '@/common/logger';
import { AdvanceApolloContext, TMediaType } from '@/index';
import { getAppBaseUrl, parseFileName } from '@/common/helpers';
import { ACCOUNT_ID_COOKIE } from '@/common/constants';
import GRAPHQL_CLIENT from '../network/graphql.service';
import { HttpService } from '../network/http.service';

const httpService = new HttpService({ baseUrl: `${getAppBaseUrl()}/api/media` });

export default class AudienceService {
  async getKeywords(
    variables: AudienceTargetKeywordsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<AudienceTargetKeywordsQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AudienceTargetKeywordsDocument,
        variables,
        context,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async getKeyValues(
    variables: AudienceTargetKeyValuesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<AudienceTargetKeyValuesQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AudienceTargetKeyValuesDocument,
        variables,
        context,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async getKeyValuesById(
    variables: AudienceTargetKeyValuesByIdQueryVariables,
  ): Promise<FetchResult<AudienceTargetKeyValuesByIdQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AudienceTargetKeyValuesByIdDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async getMultipleKeyValuesById(
    variables: AudienceTargetKeyValuesByIdQueryVariables[],
  ): Promise<FetchResult<AudienceTargetKeyValuesByIdQuery>[]> {
    try {
      const apiCalls = variables.map(item => this.getKeyValuesById(item));
      const response = await Promise.all(apiCalls);
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async createCohort(variables: CreateCohortMutationVariables): Promise<FetchResult<CreateCohortMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateCohortDocument,
        variables,
      });
      return response;
    } catch (err) {
      logger.error('Error while creating campaign');
      logger.error(err);
      throw err;
    }
  }

  async updateCohort(variables: UpdateCohortMutationVariables): Promise<FetchResult<UpdateCohortMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateCohortDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while updating audience status');
      logger.error(error);
      throw error;
    }
  }

  async updateCohortStatus(
    variables: UpdateCohortStatusMutationVariables,
  ): Promise<FetchResult<UpdateCohortStatusMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateCohortStatusDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while updating cohort');
      logger.error(error);
      throw error;
    }
  }

  async updateMultipleCohortStatus(
    variables: UpdateCohortStatusMutationVariables[],
  ): Promise<FetchResult<UpdateCohortStatusMutation>[]> {
    try {
      const APICalls = variables.map(item => this.updateCohortStatus(item));
      const response = await Promise.all(APICalls);
      return response;
    } catch (error) {
      logger.error('Error while updating cohort');
      logger.error(error);
      throw error;
    }
  }

  async deleteCohort(cohortId: string): Promise<FetchResult<DeleteCohortByIdMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: DeleteCohortByIdDocument,
        variables: { id: cohortId },
      });
      return response;
    } catch (error) {
      logger.error('Error while deleting cohort');
      logger.error(error);
      throw error;
    }
  }

  async getCohorts(
    variables: CohortsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<CohortsQuery>> {
    try {
      const { page, pageSize, filters, sort } = variables;
      const response = await GRAPHQL_CLIENT.query({
        query: CohortsDocument,
        variables: {
          page,
          pageSize,
          filters,
          sort,
        },
        context,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async getCohortById(variables: CohortByIdQueryVariables): Promise<FetchResult<CohortByIdQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: CohortByIdDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async getMultipleCohortById(variables: CohortByIdQueryVariables[]): Promise<FetchResult<CohortByIdQuery>[]> {
    try {
      const apiCalls = variables.map(item => this.getCohortById(item));
      const response = await Promise.all(apiCalls);
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async createKeyValue(
    input: AudienceTargetKeyValuesInput,
  ): Promise<FetchResult<CreateAudienceTargetKeyValuesMutation>> {
    try {
      const keyValueResp = await GRAPHQL_CLIENT.mutate({
        mutation: CreateAudienceTargetKeyValuesDocument,
        variables: {
          audienceTargetKeyValuesInput: input,
        },
      });
      return keyValueResp;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async updateKeyValue(
    id: any,
    input: AudienceTargetKeyValuesInput,
  ): Promise<FetchResult<UpdateAudienceTargetKeyValuesMutation>> {
    try {
      const keyValueResp = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAudienceTargetKeyValuesDocument,
        variables: {
          id,
          audienceTargetKeyValuesInput: input,
        },
      });
      return keyValueResp;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async deleteKeyValue(
    variables: DeleteAudienceTargetKeyValuesByIdMutationVariables,
  ): Promise<FetchResult<DeleteAudienceTargetKeyValuesByIdMutation>> {
    try {
      const keyValueResp = await GRAPHQL_CLIENT.mutate({
        mutation: DeleteAudienceTargetKeyValuesByIdDocument,
        variables,
      });
      return keyValueResp;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async deleteMultipleKeyValue(
    variables: DeleteAudienceTargetKeyValuesByIdMutationVariables[],
  ): Promise<FetchResult<DeleteAudienceTargetKeyValuesByIdMutation>[]> {
    try {
      const keyValueReq = variables.map(variable => this.deleteKeyValue(variable));
      const keyValueResp = await Promise.all(keyValueReq);
      return keyValueResp;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async updateKeyValueStatus(
    variables: UpdateAudienceTargetKeyValuesStatusMutationVariables,
  ): Promise<FetchResult<UpdateAudienceTargetKeyValuesStatusMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAudienceTargetKeyValuesStatusDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async updateMultipleKeyValueStatus(
    variables: UpdateAudienceTargetKeyValuesStatusMutationVariables[],
  ): Promise<FetchResult<UpdateAudienceTargetKeyValuesStatusMutation>[]> {
    try {
      const requests = variables.map(item => this.updateKeyValueStatus(item));
      const responses = await Promise.all(requests);
      return responses;
    } catch (error) {
      logger.error(error);
      return [];
    }
  }

  async uploadCohortFile(mediaFile: any, fileName?: string): Promise<TMediaType> {
    try {
      const formData = new FormData();
      const accountId = getCookie(ACCOUNT_ID_COOKIE);
      formData.append('file', mediaFile, fileName);
      const response = await httpService.post(`/v1/audience-target/cohorts/upload/${accountId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response;
    } catch (error) {
      logger.error('unable to upload media file');
      logger.error(error);
      throw error;
    }
  }

  async deleteUploadedCohortFile(
    variables: DeleteUploadedCohortFileMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<DeleteUploadedCohortFileMutation | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: DeleteUploadedCohortFileDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async generateCohortFilePreSignedUrl(
    variables: GenerateCohortFilePreSignedUrlMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<GenerateCohortFilePreSignedUrlMutation | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GenerateCohortFilePreSignedUrlDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async triggerDownloadBySignedURL(variables: GenerateCohortFilePreSignedUrlMutationVariables): Promise<void> {
    try {
      const response = await this.generateCohortFilePreSignedUrl(variables);
      const downloadBtn: HTMLAnchorElement = document.createElement('a');
      downloadBtn.setAttribute('href', response?.generateCohortFilePreSignedUrl as string);
      downloadBtn.setAttribute('download', parseFileName(variables.fileId));
      document.body.appendChild(downloadBtn);
      downloadBtn.click();
      document.body.removeChild(downloadBtn);
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getCohortFileMetadata(
    variables: GetCohortFileMetadataQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetCohortFileMetadataQuery['getCohortFileMetadata'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetCohortFileMetadataDocument,
        variables,
        context,
      });
      return response.data.getCohortFileMetadata;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAudienceMatch(
    input: OffsiteAudienceMatchInput,
    context?: AdvanceApolloContext,
  ): Promise<GetAudienceMatchQuery['getAudienceMatch'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAudienceMatchDocument,
        variables: { input },
        context,
      });
      return response?.data?.getAudienceMatch ?? undefined;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteCohorts(
    variables: OffsiteCohortsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteCohortsQuery['offsiteCohorts'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteCohortsDocument,
        variables,
        context,
      });
      return response?.data?.offsiteCohorts;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteCohortById(
    variables: OffsiteCohortByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteCohortByIdQuery['offsiteCohortById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteCohortByIdDocument,
        variables,
        context,
      });
      return response?.data?.offsiteCohortById;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateOffsiteCohortStatus(
    variables: UpdateOffsiteCohortStatusMutationVariables,
  ): Promise<UpdateOffsiteCohortStatusMutation['updateOffsiteCohortStatus'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteCohortStatusDocument,
        variables,
      });
      return response?.data?.updateOffsiteCohortStatus;
    } catch (error) {
      logger.error('Error while updating offsite cohort status');
      logger.error(error);
      return undefined;
    }
  }

  async updateMultipleOffsiteCohortStatus(
    variables: UpdateOffsiteCohortStatusMutationVariables[],
  ): Promise<UpdateOffsiteCohortStatusMutation['updateOffsiteCohortStatus'][] | undefined> {
    try {
      const APICalls = variables.map(item => this.updateOffsiteCohortStatus(item));
      const response = await Promise.all(APICalls);
      return response?.filter(
        item => item !== undefined,
      ) as UpdateOffsiteCohortStatusMutation['updateOffsiteCohortStatus'][];
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async deleteOffsiteCohort(cohortId: string): Promise<FetchResult<DeleteCohortByIdMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: DeleteCohortByIdDocument,
        variables: { id: cohortId },
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  async createOffsiteCohort(
    variables: CreateOffsiteCohortMutationVariables,
  ): Promise<CreateOffsiteCohortMutation['createOffsiteCohort'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateOffsiteCohortDocument,
        variables,
      });
      return response?.data?.createOffsiteCohort;
    } catch (error) {
      logger.error('Error while creating offsite cohort');
      logger.error(error);
      return undefined;
    }
  }

  async updateOffsiteCohort(
    variables: UpdateOffsiteCohortMutationVariables,
  ): Promise<UpdateOffsiteCohortMutation['updateOffsiteCohort'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteCohortDocument,
        variables,
      });
      return response?.data?.updateOffsiteCohort;
    } catch (error) {
      logger.error('Error while updating offsite cohort');
      logger.error(error);
      return undefined;
    }
  }
}
