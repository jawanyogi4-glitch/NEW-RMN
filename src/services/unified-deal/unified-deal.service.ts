import { SearchDealsDocument, SearchDealsQuery, SearchDealsQueryVariables } from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class UnifiedDealService {
  async getDealList(
    variables: SearchDealsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<SearchDealsQuery | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: SearchDealsDocument,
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
