import {
  YieldGroupAdTagsByIdDocument,
  YieldGroupPerformanceByIdDocument,
  YieldGroupPerformanceByIdQuery,
  YieldGroupPerformanceByIdQueryVariables,
  YieldGroupAdTagsByIdQuery,
  YieldGroupAdTagsByIdQueryVariables,
  UnlinkAdTagFromYieldGroupMutationVariables,
  Maybe,
  UnlinkAdTagFromYieldGroupMutation,
  UnlinkAdTagFromYieldGroupDocument,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class YieldDetailsService {
  /**
   * @returns get Yield by Id
   */
  async yieldGroupPerformanceById(
    variables: YieldGroupPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<YieldGroupPerformanceByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: YieldGroupPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  /**
   * @returns get Yield by Id
   */
  async getYieldIdAdTags(
    variables: YieldGroupAdTagsByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<YieldGroupAdTagsByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: YieldGroupAdTagsByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async unlinkAdTagFromYieldGroup(
    variables: UnlinkAdTagFromYieldGroupMutationVariables,
  ): Promise<Maybe<UnlinkAdTagFromYieldGroupMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UnlinkAdTagFromYieldGroupDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
}
