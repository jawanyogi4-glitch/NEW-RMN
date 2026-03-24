import { FetchResult } from '@apollo/client';
import {
  AdItemAdTagTargetingPerformanceByIdDocument,
  AdItemAdTagTargetingPerformanceByIdQuery,
  AdItemAdTagTargetingPerformanceByIdQueryVariables,
  AdItemByIdDocument,
  AdItemByIdQuery,
  AdItemByIdQueryVariables,
  AdItemKeywordTargetingPerformanceByIdDocument,
  AdItemKeywordTargetingPerformanceByIdQuery,
  AdItemKeywordTargetingPerformanceByIdQueryVariables,
  AdItemPageCategoryPerformanceByIdQueryVariables,
  AdItemPageCategoryPerformanceByIdDocument,
  AdItemPageCategoryTargetingPerformanceByIdDocument,
  AdItemPageCategoryTargetingPerformanceByIdQuery,
  AdItemPageCategoryTargetingPerformanceByIdQueryVariables,
  AdItemsByIdsDocument,
  AdItemsByIdsQuery,
  AdItemsDocument,
  AdItemsQuery,
  AdItemsQueryVariables,
  CreateAdItemDocument,
  CreateAdItemMutation,
  CreateAdItemMutationVariables,
  GetAdItemInsightByIdDocument,
  GetAdItemInsightByIdQuery,
  GetAdItemInsightByIdQueryVariables,
  UpdateAdItemDocument,
  UpdateAdItemMutation,
  UpdateAdItemMutationVariables,
  UpdateAdItemStatusDocument,
  UpdateAdItemStatusMutation,
  UpdateAdItemStatusMutationVariables,
  AdItemPageCategoryPerformanceByIdQuery,
  AdItemKeywordPerformanceByIdQuery,
  AdItemKeywordPerformanceByIdQueryVariables,
  AdItemKeywordPerformanceByIdDocument,
  ApplyAdItemSuggestionMutationVariables,
  ApplyAdItemSuggestionMutation,
  Maybe,
  ApplyAdItemSuggestionDocument,
  CopyAdItemAdvanceMutation,
  CopyAdItemAdvanceDocument,
  CopyAdItemAdvanceMutationVariables,
  AdSpendInsightsQueryVariables,
  AdSpendInsightsQuery,
  AdSpendInsightsDocument,
  PeakEngagementInsightsQueryVariables,
  PeakEngagementInsightsQuery,
  PeakEngagementInsightsDocument,
  DeviceAndOsDistributionInsightsQueryVariables,
  DeviceAndOsDistributionInsightsQuery,
  AttributeFunnelInsightQueryVariables,
  AttributeFunnelInsightQuery,
  AttributeFunnelInsightDocument,
  DeviceAndOsDistributionInsightsDocument,
  AdItemGeolocationInsightsQuery,
  AdItemGeolocationInsightsQueryVariables,
  AdItemGeolocationInsightsDocument,
  GetAdItemEstimateQuery,
  GetAdItemEstimateQueryVariables,
  GetAdItemEstimateDocument,
  GetAdItemApprovalRulesMutationVariables,
  GetAdItemApprovalRulesMutation,
  GetAdItemApprovalRulesDocument,
  GetAdItemRecommendationByIdDocument,
  GetAdItemRecommendationByIdQuery,
  GetAdItemRecommendationByIdQueryVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class AdItemService {
  async getAdItems(
    variables: AdItemsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<AdItemsQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemsDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching ad-items');
      logger.error(err);
      throw err;
    }
  }

  async getAdItemById(
    variables: AdItemByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<AdItemByIdQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemByIdDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching ad-item by id');
      logger.error(err);
      throw err;
    }
  }

  async getAdItemsByIds(ids: string[]): Promise<FetchResult<AdItemsByIdsQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemsByIdsDocument,
        variables: {
          ids,
        },
      });
      return response;
    } catch (error) {
      logger.error('Error while fetching ad-item by id');
      logger.error(error);
      throw error;
    }
  }

  async getAdItemRecommendationById(
    variables: GetAdItemRecommendationByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetAdItemRecommendationByIdQuery['getAdItemRecommendationById']> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAdItemRecommendationByIdDocument,
        variables,
        context,
      });
      return response.data?.getAdItemRecommendationById ?? undefined;
    } catch (error) {
      logger.error('Error while fetching ad-item recommendations by id');
      logger.error(error);
      throw error;
    }
  }

  async getAdItemsInsightsByIds(
    variables: GetAdItemInsightByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetAdItemInsightByIdQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAdItemInsightByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching ad-item insights by id');
      logger.error(error);
      throw error;
    }
  }

  async createAdItem(variables: CreateAdItemMutationVariables): Promise<FetchResult<CreateAdItemMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateAdItemDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while creating ad-item');
      logger.error(error);
      throw error;
    }
  }

  async updateAdItem(variables: UpdateAdItemMutationVariables): Promise<FetchResult<UpdateAdItemMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAdItemDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while updating ad-item');
      logger.error(error);
      throw error;
    }
  }

  async updateAdItemStatus(
    variables: UpdateAdItemStatusMutationVariables,
  ): Promise<FetchResult<UpdateAdItemStatusMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAdItemStatusDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while suspending Ad Item');
      logger.error(error);
      throw error;
    }
  }

  async updateMultipleAdItemStatus(
    campaigns: UpdateAdItemStatusMutationVariables[],
  ): Promise<FetchResult<UpdateAdItemStatusMutation>[]> {
    try {
      const APIcalls = campaigns.map(variables => this.updateAdItemStatus(variables));
      const response = await Promise.all(APIcalls);
      return response;
    } catch (error) {
      logger.error('Error while suspending Ad Item');
      logger.error(error);
      throw error;
    }
  }

  async copyAdItemAdvance(
    variables: CopyAdItemAdvanceMutationVariables,
  ): Promise<CopyAdItemAdvanceMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CopyAdItemAdvanceDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while creating ad-item');
      logger.error(error);
      return undefined;
    }
  }

  async getCategoryTargetingPerformanceById(
    variables: AdItemPageCategoryTargetingPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AdItemPageCategoryTargetingPerformanceByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemPageCategoryTargetingPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getPageCategoryPerformanceById(
    variables: AdItemPageCategoryPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AdItemPageCategoryPerformanceByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemPageCategoryPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getKeywordPerformanceById(
    variables: AdItemKeywordPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AdItemKeywordPerformanceByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemKeywordPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getKeywordTargetingPerformanceById(
    variables: AdItemKeywordTargetingPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AdItemKeywordTargetingPerformanceByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemKeywordTargetingPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAdTagTargetingPerformanceById(
    variables: AdItemAdTagTargetingPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AdItemAdTagTargetingPerformanceByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemAdTagTargetingPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async applyAdItemSuggestions(
    variables: ApplyAdItemSuggestionMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<ApplyAdItemSuggestionMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ApplyAdItemSuggestionDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while updating insights bid suggestion');
      logger.error(error);
      return undefined;
    }
  }

  async getAdSpendInsights(
    variables: AdSpendInsightsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AdSpendInsightsQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdSpendInsightsDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
  async getPeakEngagementInsights(
    variables: PeakEngagementInsightsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<PeakEngagementInsightsQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: PeakEngagementInsightsDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
  async getDeviceAndOsDistributionInsights(
    variables: DeviceAndOsDistributionInsightsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<DeviceAndOsDistributionInsightsQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: DeviceAndOsDistributionInsightsDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
  async getAttributeFunnelInsight(
    variables: AttributeFunnelInsightQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AttributeFunnelInsightQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AttributeFunnelInsightDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAdItemGeolocationInsights(
    variables: AdItemGeolocationInsightsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<AdItemGeolocationInsightsQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdItemGeolocationInsightsDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAdItemEstimates(
    variables: GetAdItemEstimateQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetAdItemEstimateQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAdItemEstimateDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAdItemApprovalRules(
    variables: GetAdItemApprovalRulesMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetAdItemApprovalRulesMutation | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAdItemApprovalRulesDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
}
