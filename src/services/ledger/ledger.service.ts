import {
  CreateLedgerExportReportDocument,
  CreateLedgerExportReportMutation,
  CreateLedgerExportReportMutationVariables,
  LedgerEntriesDocument,
  LedgerEntriesQuery,
  LedgerEntriesQueryVariables,
  Maybe,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class LedgerService {
  async getLedgerEntries(
    variables: LedgerEntriesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<LedgerEntriesQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: LedgerEntriesDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async createLedgerExportReport(
    variables: CreateLedgerExportReportMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<CreateLedgerExportReportMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateLedgerExportReportDocument,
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
