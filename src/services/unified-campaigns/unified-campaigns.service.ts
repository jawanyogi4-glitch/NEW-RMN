import {
  ApplyOffsiteRecommendationDocument,
  ApplyOffsiteRecommendationMutation,
  ApplyOffsiteRecommendationMutationVariables,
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
  GetOffsiteOptimisationCampaignSettingsDocument,
  GetOffsiteOptimisationCampaignSettingsQuery,
  GetOffsiteOptimisationCampaignSettingsQueryVariables,
  GetUnifiedAdItemsDocument,
  GetUnifiedAdItemsQuery,
  GetUnifiedAdItemsQueryVariables,
  GetUnifiedCampaignDocument,
  GetUnifiedCampaignQuery,
  GetUnifiedCampaignsByWalletIdDocument,
  GetUnifiedCampaignsByWalletIdQuery,
  GetUnifiedCampaignsByWalletIdQueryVariables,
  GetUnifiedCampaignsDocument,
  GetUnifiedCampaignsQueryVariables,
  OffsiteCampaignAlertsDocument,
  OffsiteCampaignAlertsQuery,
  OffsiteCampaignAlertsQueryVariables,
  OffsiteCampaignInsightsDocument,
  OffsiteCampaignInsightsQuery,
  OffsiteCampaignInsightsQueryVariables,
  OffsiteCampaignOptimisationsDocument,
  OffsiteCampaignOptimisationsQuery,
  OffsiteCampaignOptimisationsQueryVariables,
  OffsiteCampaignRecommendationsDocument,
  OffsiteCampaignRecommendationsQuery,
  OffsiteCampaignRecommendationsQueryVariables,
  OffsiteCampaignTargetingPerformanceDocument,
  OffsiteCampaignTargetingPerformanceQuery,
  OffsiteCampaignTargetingPerformanceQueryVariables,
  OffsiteChannelListingDocument,
  OffsiteChannelListingQuery,
  OffsiteChannelListingQueryVariables,
  OffsiteOptimisationAuditLogsDocument,
  OffsiteOptimisationAuditLogsQuery,
  OffsiteOptimisationAuditLogsQueryVariables,
  OffsitePerformingCampaignHierarchyDocument,
  OffsitePerformingCampaignHierarchyQuery,
  OffsitePerformingCampaignHierarchyQueryVariables,
  OffsiteTargetingPerformanceDocument,
  OffsiteTargetingPerformanceQuery,
  OffsiteTargetingPerformanceQueryVariables,
  SearchYoutubeChannelsDocument,
  SearchYoutubeChannelsQuery,
  SearchYoutubeChannelsQueryVariables,
  SearchYoutubeVideosDocument,
  SearchYoutubeVideosQuery,
  SearchYoutubeVideosQueryVariables,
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
  UpdateOffsiteOptimisationCampaignSettingsDocument,
  UpdateOffsiteOptimisationCampaignSettingsMutation,
  UpdateOffsiteOptimisationCampaignSettingsMutationVariables,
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
      return response.data.getUnifiedCampaigns as UnifiedCampaignResponse;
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

  // Optimization related APIs

  async GetOffsiteOptimisationCampaignSettings(
    variables: GetOffsiteOptimisationCampaignSettingsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteOptimisationCampaignSettingsQuery['getOffsiteOptimisationCampaignSettings'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteOptimisationCampaignSettingsDocument,
        variables,
        context,
      });
      return response?.data?.getOffsiteOptimisationCampaignSettings;
    } catch (error) {
      logger.error('Error while fetching offsite campaign settings');
      logger.error(error);
      return undefined;
    }
  }

  async UpdateOffsiteOptimisationCampaignSettings(
    variables: UpdateOffsiteOptimisationCampaignSettingsMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<UpdateOffsiteOptimisationCampaignSettingsMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteOptimisationCampaignSettingsDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while updating offsite campaign settings');
      logger.error(err);
      return undefined;
    }
  }

  async offsiteCampaignAlerts(
    variables: OffsiteCampaignAlertsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteCampaignAlertsQuery['offsiteCampaignAlerts'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteCampaignAlertsDocument,
        variables,
        context,
      });
      return response?.data?.offsiteCampaignAlerts;
    } catch (error) {
      logger.error('Error while fetching offsite campaign alerts');
      logger.error(error);
      return undefined;
    }
  }

  async offsitePerformingCampaignHierarchy(
    variables: OffsitePerformingCampaignHierarchyQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsitePerformingCampaignHierarchyQuery['offsitePerformingCampaignHierarchy'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsitePerformingCampaignHierarchyDocument,
        variables,
        context,
      });
      return response?.data?.offsitePerformingCampaignHierarchy;
    } catch (error) {
      logger.error('Error while fetching offsite performing campaign hierarchy');
      logger.error(error);
      return undefined;
    }
  }

  async ApplyOffsiteRecommendation(
    variables: ApplyOffsiteRecommendationMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<ApplyOffsiteRecommendationMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ApplyOffsiteRecommendationDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while applying offsite recommendation');
      logger.error(err);
      return undefined;
    }
  }

  async offsiteCampaignRecommendations(
    variables: OffsiteCampaignRecommendationsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteCampaignRecommendationsQuery['offsiteCampaignRecommendations'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteCampaignRecommendationsDocument,
        variables,
        context,
      });
      return response?.data?.offsiteCampaignRecommendations;
    } catch (error) {
      logger.error('Error while fetching offsite campaign recommendations');
      logger.error(error);
      return undefined;
    }
  }

  async offsiteCampaignOptimisations(
    variables: OffsiteCampaignOptimisationsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteCampaignOptimisationsQuery['offsiteCampaignOptimisations'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteCampaignOptimisationsDocument,
        variables,
        context,
      });
      return response?.data?.offsiteCampaignOptimisations;
    } catch (error) {
      logger.error('Error while fetching offsite campaign optimisations');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteOptimisationAuditLogs(
    variables: OffsiteOptimisationAuditLogsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteOptimisationAuditLogsQuery['offsiteOptimisationAuditLogs'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteOptimisationAuditLogsDocument,
        variables,
        context,
      });
      return response?.data?.offsiteOptimisationAuditLogs;
    } catch (error) {
      logger.error('Error while fetching offsite optimisation audit logs');
      logger.error(error);
      return undefined;
    }
  }

  async searchYoutubeChannels(
    variables: SearchYoutubeChannelsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<SearchYoutubeChannelsQuery['searchYoutubeChannels'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: SearchYoutubeChannelsDocument,
        variables,
        context,
      });
      return response?.data?.searchYoutubeChannels;
    } catch (error) {
      logger.error('Error while searching YouTube channels');
      logger.error(error);
      return undefined;
    }
  }

  async searchYoutubeVideos(
    variables: SearchYoutubeVideosQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<SearchYoutubeVideosQuery['searchYoutubeVideos'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: SearchYoutubeVideosDocument,
        variables,
        context,
      });
      return response?.data?.searchYoutubeVideos;
    } catch (error) {
      logger.error('Error while searching YouTube videos');
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedCampaignsByWalletId(
    variables: GetUnifiedCampaignsByWalletIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetUnifiedCampaignsByWalletIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedCampaignsByWalletIdDocument,
        variables,
        context,
      });
      return response?.data;
    } catch (error) {
      logger.error('Error while fetching unified campaigns by wallet id');
      logger.error(error);
      return undefined;
    }
  }
}
