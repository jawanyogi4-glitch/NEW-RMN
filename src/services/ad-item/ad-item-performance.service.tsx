import {
  AdItemTargetingPerformanceByIdDocument,
  AdItemTargetingPerformanceByIdQuery,
  AdItemTargetingPerformanceByIdQueryVariables,
  AdItemTargetingPerformanceOverviewByIdDocument,
  AdItemTargetingPerformanceOverviewByIdQuery,
  AdItemTargetingPerformanceOverviewByIdQueryVariables,
  Maybe,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class AdItemPerformanceService {
  async getAdItemTargetingPerformanceOverview(
    variables: AdItemTargetingPerformanceOverviewByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<AdItemTargetingPerformanceOverviewByIdQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: AdItemTargetingPerformanceOverviewByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching Ad Item Targeting Performance Overview');
      logger.error(error);
      return undefined;
    }
  }

  async getAdItemTargetingPerformanceById(
    variables: AdItemTargetingPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<AdItemTargetingPerformanceByIdQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: AdItemTargetingPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching Ad Item Targeting Performance');
      logger.error(error);
      return undefined;
    }
  }
}
