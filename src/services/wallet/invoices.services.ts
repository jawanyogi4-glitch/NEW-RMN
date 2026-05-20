import {
  CcInvoicesDocument,
  CcInvoicesQuery,
  CcInvoicesQueryVariables,
  DownloadWalletCcInvoicePdfDocument,
  DownloadWalletCcInvoicePdfQuery,
  DownloadWalletCcInvoicePdfQueryVariables,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class InvoicesService {
  async getInvoices(
    variables: CcInvoicesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<CcInvoicesQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: CcInvoicesDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching invoices', error);
      return undefined;
    }
  }

  async downloadInvoice(
    variables: DownloadWalletCcInvoicePdfQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<DownloadWalletCcInvoicePdfQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: DownloadWalletCcInvoicePdfDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while downloading invoice', error);
      return undefined;
    }
  }
}
