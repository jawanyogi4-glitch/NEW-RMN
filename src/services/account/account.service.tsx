import { UpdateAccountDocument, UpdateAccountMutation, UpdateAccountMutationVariables } from 'types';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '@/services/network/graphql.service';

export default class AccountService {
  async updateAccountById(
    variables: UpdateAccountMutationVariables,
  ): Promise<UpdateAccountMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAccountDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
}
