import {
  CrossPlatformAdTypePerformanceDocument,
  CrossPlatformAdTypePerformanceQuery,
  CrossPlatformAdTypePerformanceQueryVariables,
  CrossPlatformChannelPerformanceDocument,
  CrossPlatformChannelPerformanceQuery,
  CrossPlatformChannelPerformanceQueryVariables,
  RevenueGeneratedForEachChannelDocument,
  RevenueGeneratedForEachChannelQuery,
  RevenueGeneratedForEachChannelQueryVariables,
  SpendGeneratedForEachChannelDocument,
  SpendGeneratedForEachChannelQuery,
  SpendGeneratedForEachChannelQueryVariables,
  TopPerformingCampaignsDocument,
  TopPerformingCampaignsQuery,
  TopPerformingCampaignsQueryVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class UnifiedDashboardService {
  async RevenueGeneratedForEachChannel(
    variables: RevenueGeneratedForEachChannelQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<RevenueGeneratedForEachChannelQuery['revenueGeneratedForEachChannel'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: RevenueGeneratedForEachChannelDocument,
        variables,
        context,
      });
      return response?.data?.revenueGeneratedForEachChannel;
    } catch (error) {
      logger.error('Error while fetching offsite revenue generated performance');
      logger.error(error);
      return undefined;
    }
  }

  async SpendGeneratedForEachChannel(
    variables: SpendGeneratedForEachChannelQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<SpendGeneratedForEachChannelQuery['spendGeneratedForEachChannel'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: SpendGeneratedForEachChannelDocument,
        variables,
        context,
      });
      return response?.data?.spendGeneratedForEachChannel;
    } catch (error) {
      logger.error('Error while fetching offsite spend generated performance');
      logger.error(error);
      return undefined;
    }
  }

  async CrossPlatformChannelPerformance(
    variables: CrossPlatformChannelPerformanceQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<CrossPlatformChannelPerformanceQuery['crossPlatformChannelPerformance'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: CrossPlatformChannelPerformanceDocument,
        variables,
        context,
      });
      return response?.data?.crossPlatformChannelPerformance;
    } catch (error) {
      logger.error('Error while fetching offsite cross platform performance');
      logger.error(error);
      return undefined;
    }
  }

  async CrossPlatformAdTypePerformance(
    variables: CrossPlatformAdTypePerformanceQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<CrossPlatformAdTypePerformanceQuery['crossPlatformAdTypePerformance'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: CrossPlatformAdTypePerformanceDocument,
        variables,
        context,
      });
      return response?.data?.crossPlatformAdTypePerformance;
    } catch (error) {
      logger.error('Error while fetching offsite cross platform Ad performance');
      logger.error(error);
      return undefined;
    }
  }

  async TopPerformingCampaigns(
    variables: TopPerformingCampaignsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<TopPerformingCampaignsQuery['topPerformingCampaigns'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: TopPerformingCampaignsDocument,
        variables,
        context,
      });
      return response?.data?.topPerformingCampaigns;
    } catch (error) {
      logger.error('Error while fetching top performing campaigns');
      logger.error(error);
      return undefined;
    }
  }
}
