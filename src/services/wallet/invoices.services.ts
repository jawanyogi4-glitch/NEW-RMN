import {
  CcInvoicesDocument,
  CcInvoicesQuery,
  CcInvoicesQueryVariables,
  CcInvoicesSummaryDocument,
  CcInvoicesSummaryQueryVariables,
  DownloadWalletCcInvoicePdfDocument,
  DownloadWalletCcInvoicePdfQuery,
  DownloadWalletCcInvoicePdfQueryVariables,
  MarkCcInvoicePaidDocument,
  MarkCcInvoicePaidMutationVariables,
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

  async markInvoiceAsPaid(variables: MarkCcInvoicePaidMutationVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: MarkCcInvoicePaidDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while marking CC invoice as paid');
      logger.error(error);
      return undefined;
    }
  }

  async getInvoicesSummary(variables: CcInvoicesSummaryQueryVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: CcInvoicesSummaryDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching invoices summary');
      logger.error(error);
      return undefined;
    }
  }
}
