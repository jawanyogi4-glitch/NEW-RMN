import { FetchResult } from '@apollo/client';
import {
  CreateMediaPlanDocument,
  CreateMediaPlanMutation,
  CreateMediaPlanMutationVariables,
  GetMediaBudgetDistributionDocument,
  GetMediaBudgetDistributionQuery,
  GetMediaBudgetDistributionQueryVariables,
  GetMediaPlanByIdDocument,
  GetMediaPlanByIdQuery,
  GetMediaPlanByIdQueryVariables,
  GetMediaPlanEstimatedPerformanceDocument,
  GetMediaPlanEstimatedPerformanceQuery,
  GetMediaPlanEstimatedPerformanceQueryVariables,
  GetMediaPlanVersionsDocument,
  GetMediaPlanVersionsQuery,
  GetMediaPlanVersionsQueryVariables,
  Maybe,
  PublishMediaPlanDocument,
  PublishMediaPlanMutation,
  PublishMediaPlanMutationVariables,
  UnifiedActivityLogDocument,
  UnifiedActivityLogQuery,
  UnifiedActivityLogQueryVariables,
  UnifiedActivityMarkAllAsSeenDocument,
  UnifiedPendingChangesDocument,
  UnifiedPendingChangesQuery,
  UnifiedPendingChangesQueryVariables,
  UnifiedUserActivityLogsDocument,
  UnifiedUserActivityLogsQuery,
  UnifiedUserActivityLogsQueryVariables,
  UpdateMediaPlanDocument,
  UpdateMediaPlanMutation,
  UpdateMediaPlanMutationVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class UnifiedMediaPlanService {
  async createMediaPlan(
    variables: CreateMediaPlanMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<CreateMediaPlanMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateMediaPlanDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateMediaPlan(
    variables: UpdateMediaPlanMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdateMediaPlanMutation['updateMediaPlan'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateMediaPlanDocument,
        variables,
        context,
      });
      return response?.data?.updateMediaPlan;
    } catch (error) {
      logger.error(error);
    }
  }

  async getMediaPlanById(
    variables: GetMediaPlanByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetMediaPlanByIdQuery['getMediaPlanById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetMediaPlanByIdDocument,
        variables,
        context,
      });
      return response?.data?.getMediaPlanById;
    } catch (error) {
      logger.error(error);
    }
  }

  async getUnifiedPendingChanges(
    variables: UnifiedPendingChangesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedPendingChangesQuery['unifiedPendingChanges'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedPendingChangesDocument,
        variables,
        context,
      });
      return response?.data?.unifiedPendingChanges;
    } catch (error) {
      logger.error(error);
    }
  }

  async publishMediaPlan(
    variables: PublishMediaPlanMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<PublishMediaPlanMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: PublishMediaPlanDocument,
        variables,
        context,
      });
      return response;
    } catch (error) {
      logger.error(error);
    }
  }

  async getMediaPlanActivityLogs(
    variables: UnifiedActivityLogQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedActivityLogQuery['unifiedActivityLog'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedActivityLogDocument,
        variables,
        context,
      });
      return response?.data?.unifiedActivityLog;
    } catch (error) {
      logger.error(error);
    }
  }

  async getAllUnifiedActivities(
    variables: UnifiedUserActivityLogsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedUserActivityLogsQuery['unifiedUserActivityLogs'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedUserActivityLogsDocument,
        variables,
        context,
      });
      return response?.data?.unifiedUserActivityLogs;
    } catch (error) {
      logger.error(error);
    }
  }

  async markAllActivityLogsAsSeen(context?: AdvanceApolloContext): Promise<boolean | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UnifiedActivityMarkAllAsSeenDocument,
        context,
      });
      return response?.data?.unifiedActivityMarkAllAsSeen;
    } catch (error) {
      logger.error(error);
    }
  }

  async getMediaPlanVersionGroups(
    variables: GetMediaPlanVersionsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetMediaPlanVersionsQuery['getMediaPlanVersions'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetMediaPlanVersionsDocument,
        variables,
        context,
      });
      return response?.data?.getMediaPlanVersions;
    } catch (error) {
      logger.error(error);
    }
  }

  async getMediaPlanEstimatedPerformance(
    variables: GetMediaPlanEstimatedPerformanceQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetMediaPlanEstimatedPerformanceQuery['getMediaPlanEstimatedPerformance'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetMediaPlanEstimatedPerformanceDocument,
        variables,
        context,
      });
      return response?.data?.getMediaPlanEstimatedPerformance;
    } catch (error) {
      logger.error(error);
    }
  }

  async getMediaBudgetDistribution(
    variables: GetMediaBudgetDistributionQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetMediaBudgetDistributionQuery['getMediaPlanById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetMediaBudgetDistributionDocument,
        variables,
        context,
      });
      return response?.data?.getMediaPlanById;
    } catch (error) {
      logger.error(error);
    }
  }
}
