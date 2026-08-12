import { FetchResult } from '@apollo/client';
import {
  CreateUnifiedAdItemDocument,
  CreateUnifiedAdItemMutation,
  CreateUnifiedAdItemMutationVariables,
  GetFilteredPlacementsDocument,
  GetFilteredPlacementsQuery,
  GetFilteredPlacementsQueryVariables,
  GetOffsiteAdItemByIdDocument,
  GetOffsiteAdItemByIdQuery,
  GetOffsiteAdItemByIdQueryVariables,
  GetOffsiteAdItemsDocument,
  GetOffsiteAdItemsQuery,
  GetOffsiteAdItemsQueryVariables,
  GetUnifiedAdItemDocument,
  GetUnifiedAdItemQuery,
  GetUnifiedAdItemQueryVariables,
  GetUnifiedAdItemsDocument,
  GetUnifiedAdItemsQuery,
  GetUnifiedAdItemsQueryVariables,
  GetUnifiedAdSlotsAdvancedDocument,
  GetUnifiedAdSlotsAdvancedQuery,
  GetUnifiedAdSlotsAdvancedQueryVariables,
  OffsiteAdSetInsightsDocument,
  OffsiteAdSetInsightsQuery,
  OffsiteAdSetInsightsQueryVariables,
  OffsiteAdSetTargetingPerformanceDocument,
  OffsiteAdSetTargetingPerformanceQuery,
  OffsiteAdSetTargetingPerformanceQueryVariables,
  OffsiteCategoriesDocument,
  OffsiteCategoriesQuery,
  OffsiteCategoriesQueryVariables,
  SearchUnifiedAdItemsDocument,
  SearchUnifiedAdItemsQuery,
  SearchUnifiedAdItemsQueryVariables,
  UpdateOffsiteAdItemByIdDocument,
  UpdateOffsiteAdItemByIdMutation,
  UpdateOffsiteAdItemByIdMutationVariables,
  UpdateOffsiteAdItemStatusDocument,
  UpdateOffsiteAdItemStatusMutation,
  UpdateOffsiteAdItemStatusMutationVariables,
  UpdateUnifiedAdItemDocument,
  UpdateUnifiedAdItemMutation,
  UpdateUnifiedAdItemMutationVariables,
  UpdateUnifiedAdItemStatusDocument,
  UpdateUnifiedAdItemStatusMutation,
  UpdateUnifiedAdItemStatusMutationVariables,
  BulkUpdateUnifiedAdItemBudgetAndDatesDocument,
  BulkUpdateUnifiedAdItemBudgetAndDatesMutation,
  BulkUpdateUnifiedAdItemBudgetAndDatesMutationVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';
import Languages from './mock/language-helper.json';

export type LanguagesType = typeof Languages | undefined;

export default class UnifiedAdItemService {
  async getLanguages(): Promise<LanguagesType> {
    try {
      return Languages;
    } catch (error) {
      logger.error('Error while fetching languages');
      logger.error(error);
      return undefined;
    }
  }

  async getAdItems(
    variables: GetUnifiedAdItemsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<GetUnifiedAdItemsQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedAdItemsDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching Meta ad-items');
      logger.error(err);
      return undefined;
    }
  }

  async getAdItemById(
    variables: GetUnifiedAdItemQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<GetUnifiedAdItemQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedAdItemDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching Meta ad-items');
      logger.error(err);
      return undefined;
    }
  }

  async createAdItem(
    variables: CreateUnifiedAdItemMutationVariables,
  ): Promise<FetchResult<CreateUnifiedAdItemMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateUnifiedAdItemDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while creating ad-item');
      logger.error(error);
      return undefined;
    }
  }

  async updateAdItem(
    variables: UpdateUnifiedAdItemMutationVariables,
  ): Promise<FetchResult<UpdateUnifiedAdItemMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateUnifiedAdItemDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while updating ad-item');
      logger.error(error);
      return undefined;
    }
  }

  async updateAdItemStatus(
    variables: UpdateUnifiedAdItemStatusMutationVariables,
  ): Promise<FetchResult<UpdateUnifiedAdItemStatusMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateUnifiedAdItemStatusDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while updating ad-item status');
      logger.error(error);
      return undefined;
    }
  }

  async archiveAdItem(
    variables: UpdateUnifiedAdItemStatusMutationVariables,
  ): Promise<FetchResult<UpdateUnifiedAdItemStatusMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateUnifiedAdItemStatusDocument,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error while archiving ad-item');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteCategories(
    variables: OffsiteCategoriesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteCategoriesQuery['offsiteCategories'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: OffsiteCategoriesDocument,
        variables,
        context,
      });
      return response?.data?.offsiteCategories;
    } catch (error) {
      logger.error('Error while archiving ad-item');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteAdSetInsights(
    variables: OffsiteAdSetInsightsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteAdSetInsightsQuery['offsiteAdSetInsights'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: OffsiteAdSetInsightsDocument,
        variables,
        context,
      });
      return response?.data?.offsiteAdSetInsights;
    } catch (error) {
      logger.error('Error while archiving ad-item');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteAdSetTargetingPerformance(
    variables: OffsiteAdSetTargetingPerformanceQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<OffsiteAdSetTargetingPerformanceQuery['offsiteAdSetTargetingPerformance'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteAdSetTargetingPerformanceDocument,
        variables,
        context,
      });
      return response?.data?.offsiteAdSetTargetingPerformance;
    } catch (error) {
      logger.error('Error while fetching offsite ad set targeting performance');
      logger.error(error);
      return undefined;
    }
  }

  async getSocialPlacements(
    variables: GetFilteredPlacementsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetFilteredPlacementsQuery['getUnifiedPlacements'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetFilteredPlacementsDocument,
        variables,
        context,
      });
      return response?.data?.getUnifiedPlacements;
    } catch (error) {
      logger.error('Error while archiving ad-item');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteAdItems(
    variables: GetOffsiteAdItemsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteAdItemsQuery['getOffsiteAdItems'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteAdItemsDocument,
        variables,
        context,
      });
      return response?.data?.getOffsiteAdItems;
    } catch (error) {
      logger.error('Error while fetching offsite ad items');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteAdItemById(
    variables: GetOffsiteAdItemByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteAdItemByIdQuery['getOffsiteAdItemById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteAdItemByIdDocument,
        variables,
        context,
      });
      return response?.data?.getOffsiteAdItemById;
    } catch (error) {
      logger.error('Error while fetching offsite ad item by id');
      logger.error(error);
      return undefined;
    }
  }

  async updateOffsiteAdItemById(
    variables: UpdateOffsiteAdItemByIdMutationVariables,
    context: AdvanceApolloContext,
  ): Promise<UpdateOffsiteAdItemByIdMutation['updateOffsiteAdItemById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UpdateOffsiteAdItemByIdDocument,
        variables,
        context,
      });
      return response?.data?.updateOffsiteAdItemById;
    } catch (error) {
      logger.error('Error while fetching offsite ad item by id');
      logger.error(error);
      return undefined;
    }
  }

  async updateOffsiteAdItemStatus(
    variables: UpdateOffsiteAdItemStatusMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdateOffsiteAdItemStatusMutation['updateOffSiteAdItemStatus'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteAdItemStatusDocument,
        variables,
        context,
      });
      return response?.data?.updateOffSiteAdItemStatus;
    } catch (error) {
      logger.error('Error while updating offsite ad item status');
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedAdItemsList(
    variables: SearchUnifiedAdItemsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<SearchUnifiedAdItemsQuery | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: SearchUnifiedAdItemsDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching unified ad item');
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedAdSlotsAdvanced(
    variables: GetUnifiedAdSlotsAdvancedQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetUnifiedAdSlotsAdvancedQuery['getUnifiedAdSlotsAdvanced'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedAdSlotsAdvancedDocument,
        variables,
        context,
      });
      return response?.data?.getUnifiedAdSlotsAdvanced;
    } catch (error) {
      logger.error('Error while fetching unified ad slots advanced');
      logger.error(error);
      return undefined;
    }
  }

  async bulkUpdateUnifiedAdItemBudgetAndDates(
    variables: BulkUpdateUnifiedAdItemBudgetAndDatesMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<BulkUpdateUnifiedAdItemBudgetAndDatesMutation['bulkUpdateUnifiedAdItemBudgetAndDates'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: BulkUpdateUnifiedAdItemBudgetAndDatesDocument,
        variables,
        context,
      });
      return response?.data?.bulkUpdateUnifiedAdItemBudgetAndDates;
    } catch (error) {
      logger.error('Error while bulk updating unified ad item budget and dates');
      logger.error(error);
      return undefined;
    }
  }
}
