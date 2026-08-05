import {
  CtaScenarioResponse,
  GetCtaScenariosDocument,
  GetCtaScenariosQueryVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class CtaScenarioService {
  async getCtaScenarios(
    variables: GetCtaScenariosQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<Array<CtaScenarioResponse>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetCtaScenariosDocument,
        variables,
        context,
        fetchPolicy: 'no-cache',
      });
      return response.data.getCtaScenarios ?? [];
    } catch (err) {
      logger.error('Error while fetching CTA scenarios');
      logger.error(err);
      throw err;
    }
  }
}
