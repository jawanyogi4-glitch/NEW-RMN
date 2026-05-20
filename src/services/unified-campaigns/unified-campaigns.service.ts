import {
  ArchiveUnifiedCampaignDocument,
  ArchiveUnifiedCampaignMutation,
  ArchiveUnifiedCampaignMutationVariables,
  CreateUnifiedCampaignDocument,
  CreateUnifiedCampaignMutation,
  CreateUnifiedCampaignMutationVariables,
  FindOffsiteCampaignConfigDocument,
  FindOffsiteCampaignConfigQuery,
  FindOffsiteCampaignConfigQueryVariables,
  GetOffsiteCampaignByIdDocument,
  GetOffsiteCampaignByIdQuery,
  GetOffsiteCampaignByIdQueryVariables,
  GetOffsiteCampaignsDocument,
  GetOffsiteCampaignsQuery,
  GetOffsiteCampaignsQueryVariables,
  GetOffsiteErrorsDocument,
  GetOffsiteErrorsQuery,
  GetOffsiteErrorsQueryVariables,
  GetUnifiedAdItemsDocument,
  GetUnifiedAdItemsQuery,
  GetUnifiedAdItemsQueryVariables,
  GetUnifiedCampaignDocument,
  GetUnifiedCampaignQuery,
  GetUnifiedCampaignsDocument,
  GetUnifiedCampaignsQueryVariables,
  OffsiteCampaignInsightsDocument,
  OffsiteCampaignInsightsQuery,
  OffsiteCampaignInsightsQueryVariables,
  OffsiteCampaignTargetingPerformanceDocument,
  OffsiteCampaignTargetingPerformanceQuery,
  OffsiteCampaignTargetingPerformanceQueryVariables,
  OffsiteChannelListingDocument,
  OffsiteChannelListingQuery,
  OffsiteChannelListingQueryVariables,
  OffsiteTargetingPerformanceDocument,
  OffsiteTargetingPerformanceQuery,
  OffsiteTargetingPerformanceQueryVariables,
  TopPerformingGeoDocument,
  TopPerformingGeoQuery,
  TopPerformingGeoQueryVariables,
  UnifiedCampaignInsightsDocument,
  UnifiedCampaignInsightsQuery,
  UnifiedCampaignInsightsQueryVariables,
  UnifiedCampaignResponse,
  UpdateOffsiteCampaignByIdDocument,
  UpdateOffsiteCampaignByIdMutation,
  UpdateOffsiteCampaignByIdMutationVariables,
  UpdateOffsiteCampaignStatusDocument,
  UpdateOffsiteCampaignStatusMutation,
  UpdateOffsiteCampaignStatusMutationVariables,
  UpdateUnifiedCampaignDocument,
  UpdateUnifiedCampaignMutation,
  UpdateUnifiedCampaignMutationVariables,
  UpdateUnifiedCampaignStatusDocument,
  UpdateUnifiedCampaignStatusMutation,
  UpdateUnifiedCampaignStatusMutationVariables,
} from 'types';
import { FetchResult } from '@apollo/client';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class UnifiedCampaignService {
  async getUnifiedCampaigns(
    variables: GetUnifiedCampaignsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedCampaignResponse | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedCampaignsDocument,
        variables,
        context,
      });
      return response.data.getUnifiedCampaigns;
    } catch (err) {
      logger.error('Error while fetching campaigns');
      logger.error(err);
      return undefined;
    }
  }

  async createUnifiedCampaign(
    variables: CreateUnifiedCampaignMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<CreateUnifiedCampaignMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateUnifiedCampaignDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while creating campaign');
      logger.error(err);
      return undefined;
    }
  }

  async updateUnifiedCampaign(
    variables: UpdateUnifiedCampaignMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<UpdateUnifiedCampaignMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateUnifiedCampaignDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while updating campaign');
      logger.error(err);
      return undefined;
    }
  }

  async archiveUnifiedCampaign(
    variables: ArchiveUnifiedCampaignMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<ArchiveUnifiedCampaignMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ArchiveUnifiedCampaignDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while archiving campaign');
      logger.error(err);
      return undefined;
    }
  }

  async updateUnifiedCampaignStatus(
    variables: UpdateUnifiedCampaignStatusMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<UpdateUnifiedCampaignStatusMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateUnifiedCampaignStatusDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while updating campaign status');
      logger.error(err);
      return undefined;
    }
  }

  async getUnifiedCampaignById(
    id: string,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<GetUnifiedCampaignQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedCampaignDocument,
        variables: { id },
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching campaign details');
      logger.error(err);
      return undefined;
    }
  }

  async getUnifiedCampaignInsights(
    variables: OffsiteCampaignInsightsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<OffsiteCampaignInsightsQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteCampaignInsightsDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching offsite campaign insights');
      logger.error(err);
      return undefined;
    }
  }

  async getPerformanceTrendInsights(
    variables: UnifiedCampaignInsightsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<UnifiedCampaignInsightsQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedCampaignInsightsDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching offsite campaign insights');
      logger.error(err);
      return undefined;
    }
  }

  async getOffsiteCampaignTargetingPerformance(
    variables: OffsiteCampaignTargetingPerformanceQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteCampaignTargetingPerformanceQuery['offsiteCampaignTargetingPerformance'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteCampaignTargetingPerformanceDocument,
        variables,
        context,
      });
      return response?.data?.offsiteCampaignTargetingPerformance;
    } catch (error) {
      logger.error('Error while fetching offsite campaign targeting performance');
      logger.error(error);
      return undefined;
    }
  }

  async OffsiteChannelListing(
    variables: OffsiteChannelListingQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteChannelListingQuery['offsiteChannelListing'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteChannelListingDocument,
        variables,
        context,
      });
      return response?.data?.offsiteChannelListing;
    } catch (error) {
      logger.error('Error while fetching offsite channel listing');
      logger.error(error);
      return undefined;
    }
  }

  async TopPerformingGeo(
    variables: TopPerformingGeoQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<TopPerformingGeoQuery['topPerformingGeo'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: TopPerformingGeoDocument,
        variables,
        context,
      });
      return response?.data?.topPerformingGeo;
    } catch (error) {
      logger.error('Error while fetching offsite targeting performing geo');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteTargetingPerformance(
    variables: OffsiteTargetingPerformanceQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteTargetingPerformanceQuery['offsiteTargetingPerformance'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteTargetingPerformanceDocument,
        variables,
        context,
      });
      return response?.data?.offsiteTargetingPerformance;
    } catch (error) {
      logger.error('Error while fetching offsite campaign targeting performance');
      logger.error(error);
      return undefined;
    }
  }

  async findOffsiteCampaignConfig(
    variables: FindOffsiteCampaignConfigQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FindOffsiteCampaignConfigQuery['findOffsiteCampaignConfig']['fields'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: FindOffsiteCampaignConfigDocument,
        variables,
        context,
      });
      return response?.data?.findOffsiteCampaignConfig?.fields;
    } catch (err) {
      logger.error('Error while fetching offsite campaign insights');
      logger.error(err);
      return undefined;
    }
  }

  async getOffsiteCampaigns(
    variables: GetOffsiteCampaignsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteCampaignsQuery['getOffsiteCampaigns'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteCampaignsDocument,
        variables,
        context,
      });
      return response?.data?.getOffsiteCampaigns as GetOffsiteCampaignsQuery['getOffsiteCampaigns'];
    } catch (error) {
      logger.error('Error while fetching offsite channel listing');
      logger.error(error);
      return undefined;
    }
  }

  async getAdItemsChannelListing(
    variables: GetUnifiedAdItemsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetUnifiedAdItemsQuery['getUnifiedAdItems'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedAdItemsDocument,
        variables,
        context,
      });
      return response?.data?.getUnifiedAdItems;
    } catch (error) {
      logger.error('Error while fetching offsite ad items channel listing');
      logger.error(error);
      return undefined;
    }
  }

  async updateCampaignStatus(
    variables: UpdateOffsiteCampaignStatusMutationVariables,
  ): Promise<FetchResult<UpdateOffsiteCampaignStatusMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteCampaignStatusDocument,
        variables,
      });
      return response;
    } catch (err) {
      logger.error('Error while updating campaign status', err);
      throw err;
    }
  }

  async getOffsiteErrors(
    variables: GetOffsiteErrorsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteErrorsQuery['getOffsiteErrors'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteErrorsDocument,
        variables,
        context,
      });
      return response?.data?.getOffsiteErrors;
    } catch (error) {
      logger.error('Error while fetching offsite campaign errors');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteCampaignById(
    variables: GetOffsiteCampaignByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteCampaignByIdQuery['getOffsiteCampaignById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteCampaignByIdDocument,
        variables,
        context,
      });
      return response?.data?.getOffsiteCampaignById;
    } catch (error) {
      logger.error('Error while fetching offsite campaign by id');
      logger.error(error);
      return undefined;
    }
  }

  async updateOffsiteCampaignById(
    variables: UpdateOffsiteCampaignByIdMutationVariables,
  ): Promise<FetchResult<UpdateOffsiteCampaignByIdMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteCampaignByIdDocument,
        variables,
      });
      return response;
    } catch (err) {
      logger.error('Error while updating offsite campaign by id', err);
      throw err;
    }
  }
}
