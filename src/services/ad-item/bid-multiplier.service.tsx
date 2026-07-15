import {
  ApplyBidMultipliersDocument,
  ApplyBidMultipliersMutation,
  ApplyBidMultipliersMutationVariables,
  GetBidMultiplierApprovalRulesDocument,
  GetBidMultiplierApprovalRulesQuery,
  GetBidMultiplierApprovalRulesQueryVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class BidMultiplierService {
  async getBidMultiplierApprovalRules(
    variables: GetBidMultiplierApprovalRulesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetBidMultiplierApprovalRulesQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetBidMultiplierApprovalRulesDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching bid multiplier approval rules');
      logger.error(error);
      return undefined;
    }
  }

  async applyBidMultipliers(
    variables: ApplyBidMultipliersMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<ApplyBidMultipliersMutation | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ApplyBidMultipliersDocument,
        variables,
        context,
      });
      return response.data ?? undefined;
    } catch (error) {
      logger.error('Error while applying bid multipliers');
      logger.error(error);
      return undefined;
    }
  }
}
