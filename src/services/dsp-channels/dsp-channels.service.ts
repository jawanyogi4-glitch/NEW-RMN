import {
  AddAdAccountDocument,
  AddAdAccountMutation,
  AddAdAccountMutationVariables,
  DeleteAdAccountDocument,
  DeleteAdAccountMutationVariables,
  FindOffsiteSitemapDocument,
  FindOffsiteSitemapQueryVariables,
  GetAdAccountByIdDocument,
  GetAdAccountByIdQuery,
  GetAdAccountByIdQueryVariables,
  GetAllAdAccountsDocument,
  GetAllAdAccountsQueryVariables,
  GetAllCarterSeatsDocument,
  GetAllCarterSeatsQuery,
  GetAllCarterSeatsQueryVariables,
  GetDspChannelsDocument,
  GetDspChannelsQuery,
  GetDspChannelsQueryVariables,
  GetSeatsDocument,
  GetSeatsQuery,
  GetSeatsQueryVariables,
  OAuth2CallbackDocument,
  OAuth2CallbackMutationVariables,
  Oauth2LoginProviderDocument,
  UpdateAdAccountDocument,
  UpdateAdAccountMutationVariables,
  UpdateAdAccountStatusDocument,
  UpdateAdAccountStatusMutation,
  UpdateAdAccountStatusMutationVariables,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class DSPChannelsService {
  async getDSPChannels(
    input: GetDspChannelsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetDspChannelsQuery['dspChannels']> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetDspChannelsDocument,
        variables: input,
        context,
      });
      return response?.data?.dspChannels;
    } catch (error) {
      logger.error('Error fetching Dsp Channels', error);
      throw error;
    }
  }

  async addAdAccount(
    input: AddAdAccountMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<AddAdAccountMutation['addAdAccounts'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: AddAdAccountDocument,
        variables: input,
        context,
      });
      return response?.data?.addAdAccounts;
    } catch (error) {
      logger.error('Error adding Ad Account', error);
      return undefined;
    }
  }

  async updateAdAccount(input: UpdateAdAccountMutationVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAdAccountDocument,
        variables: input,
        context,
      });
      return response;
    } catch (error) {
      logger.error('Error updating Ad Account', error);
      return undefined;
    }
  }

  async deleteAdAccount(input: DeleteAdAccountMutationVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: DeleteAdAccountDocument,
        variables: input,
        context,
      });
      return response;
    } catch (error) {
      logger.error('Error deleting Ad Account', error);
      return undefined;
    }
  }

  async getAdAccountById(
    input: GetAdAccountByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetAdAccountByIdQuery['getAdAccountById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAdAccountByIdDocument,
        variables: input,
        context,
      });
      return response?.data?.getAdAccountById;
    } catch (error) {
      logger.error('Error getting Ad Account by ID', error);
      return undefined;
    }
  }

  async updateAccountStatus(input: UpdateAdAccountStatusMutationVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAdAccountStatusDocument,
        variables: input,
        context,
      });
      return response;
    } catch (error) {
      logger.error('Error updating Ad Account', error);
      return undefined;
    }
  }

  async getAllAdAccounts(variables?: GetAllAdAccountsQueryVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAllAdAccountsDocument,
        context,
        variables,
      });
      return response;
    } catch (error) {
      logger.error('Error getting all Ad Accounts', error);
      return undefined;
    }
  }

  async oauth2LoginProvider(provider: string, seatId?: string, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: Oauth2LoginProviderDocument,
        variables: { provider, ...(seatId != null && seatId !== '' && { seatId }) },
        context,
      });
      return response?.data?.oauth2LoginProvider;
    } catch (error) {
      logger.error('Error getting Oauth2 Login Provider', error);
      return undefined;
    }
  }

  async oAuth2Callback(variables: OAuth2CallbackMutationVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OAuth2CallbackDocument,
        variables,
        context,
      });
      return response?.data?.oAuth2Callback;
    } catch (error) {
      logger.error('Error getting Oauth2 Login Provider', error);
      return undefined;
    }
  }

  async findOffsiteSitemap(variables: FindOffsiteSitemapQueryVariables, context?: AdvanceApolloContext) {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: FindOffsiteSitemapDocument,
        variables,
        context,
      });
      return response?.data?.findOffsiteSitemap;
    } catch (error) {
      logger.error('Error finding Offsite Sitemap', error);
      return undefined;
    }
  }

  async getAllCarterSeats(
    variables: GetAllCarterSeatsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetAllCarterSeatsQuery['adAccounts'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAllCarterSeatsDocument,
        context,
        variables,
      });
      return response?.data?.adAccounts;
    } catch (error) {
      logger.error('Error getting all Carter Seats', error);
      return undefined;
    }
  }

  async updateAdAccountStatus(
    input: UpdateAdAccountStatusMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdateAdAccountStatusMutation['updateAdAccountStatus'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAdAccountStatusDocument,
        variables: input,
        context,
      });
      return response?.data?.updateAdAccountStatus;
    } catch (error) {
      logger.error('Error updating Ad Account status', error);
      return undefined;
    }
  }

  async getSeats(
    input?: GetSeatsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetSeatsQuery['seats'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: GetSeatsDocument,
        variables: input,
        context,
      });
      return response?.data?.seats;
    } catch (error) {
      logger.error('Error updating Ad Account status', error);
      return undefined;
    }
  }
}
