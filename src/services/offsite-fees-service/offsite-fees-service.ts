import {
  GetOffsiteFeesDocument,
  GetOffsiteFeesQuery,
  GetOffsiteFeesQueryVariables,
  GetOffsiteSpendTierProjectionDocument,
  GetOffsiteSpendTierProjectionQuery,
  GetOffsiteSpendTierProjectionQueryVariables,
  Maybe,
  UpsertOffsiteFeesDocument,
  UpsertOffsiteFeesMutation,
  UpsertOffsiteFeesMutationVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class OffsiteFeesService {
  async getOffsiteSpendTierProjection(
    variables: GetOffsiteSpendTierProjectionQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<GetOffsiteSpendTierProjectionQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteSpendTierProjectionDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching offsite spend tier projection');
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteFees(
    variables: GetOffsiteFeesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<GetOffsiteFeesQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteFeesDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching offsite fees');
      logger.error(error);
      return undefined;
    }
  }

  async upsertOffsiteFees(
    variables: UpsertOffsiteFeesMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<UpsertOffsiteFeesMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpsertOffsiteFeesDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while upserting offsite fees');
      logger.error(error);
      return undefined;
    }
  }
}
