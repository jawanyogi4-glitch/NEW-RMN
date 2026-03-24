import { SspPerformanceByIdDocument, SspPerformanceByIdQuery, SspPerformanceByIdQueryVariables } from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class SSPService {
  async getSSPPerformanceById(
    variables: SspPerformanceByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<SspPerformanceByIdQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: SspPerformanceByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching SSP Performance');
      logger.error(error);
      return undefined;
    }
  }
}
