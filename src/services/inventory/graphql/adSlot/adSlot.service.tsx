import { ApolloQueryResult, FetchResult } from '@apollo/client';
import {
  CreateAdSlotDocument,
  GetAdSlotByIdDocument,
  GetAdSlotsDocument,
  UpdateAdSlotByIdDocument,
  CreateAdSlotMutation,
  AdSlotsWithDistinctAdSizesQuery,
  AdSlotsWithDistinctAdSizesQueryVariables,
  AdSlotsWithDistinctAdSizesDocument,
  UpdateAdSlotByIdMutation,
  UpdateAdSlotStatusDocument,
  GetAdSlotsByIdsQuery,
  GetAdSlotsByIdsDocument,
  GetAdSlotsQueryVariables,
  GetAdSlotsQuery,
  AdSlot,
  GetAdSlotByIdQuery,
  GetAdSlotByIdQueryVariables,
  CreateAdSlotMutationVariables,
  Maybe,
  UpdateAdSlotByIdMutationVariables,
} from 'types';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '@/services/network/graphql.service';
import { AdvanceApolloContext } from '@/index';

export default class AdSlotService {
  async getAllAdSlots(
    variables?: GetAdSlotsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<ApolloQueryResult<GetAdSlotsQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAdSlotsDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching ad slots');
      logger.error(err);
      throw err;
    }
  }

  async getAdSlotById(
    variables: GetAdSlotByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetAdSlotByIdQuery | undefined> {
    try {
      const response: any = await GRAPHQL_CLIENT.query({
        query: GetAdSlotByIdDocument,
        variables,
        context,
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching ad slots by id');
      logger.error(err);
      return undefined;
    }
  }

  async adSlotsByIds(ids: string[], context?: AdvanceApolloContext): Promise<FetchResult<GetAdSlotsByIdsQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAdSlotsByIdsDocument,
        variables: {
          ids,
        },
        context,
      });
      return response;
    } catch (error) {
      logger.error('Error while fetching ad slots by id');
      logger.error(error);
      throw error;
    }
  }

  async createAdSlot(variables: CreateAdSlotMutationVariables): Promise<Maybe<CreateAdSlotMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateAdSlotDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while creating ad slot', error);
      return undefined;
    }
  }

  async updateAdSlot(
    variables: UpdateAdSlotByIdMutationVariables,
  ): Promise<Maybe<UpdateAdSlotByIdMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAdSlotByIdDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while updating ad slot');
      logger.error(error);
      return undefined;
    }
  }

  async multiStatusChangeAdSlotById(slots: AdSlot[], option: boolean): Promise<Record<string, any>> {
    try {
      await Promise.all(
        slots.map((slot: AdSlot) => {
          GRAPHQL_CLIENT.mutate({
            mutation: UpdateAdSlotStatusDocument,
            variables: {
              id: slot.id,
              status: option,
            },
          });
          return slot;
        }),
      );
      return { msg: 'Status Updated Successfully' };
    } catch (error) {
      logger.error('Error Occured Disabling Units', error);
      throw error;
    }
  }

  async statusChangeAdSlotById(id: string, option: boolean): Promise<Record<string, any>> {
    try {
      const updateSlotStatus = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateAdSlotStatusDocument,
        variables: {
          id,
          status: option,
        },
      });
      return updateSlotStatus;
    } catch (error) {
      logger.error('Error Occured Disabling Units', error);
      throw error;
    }
  }

  async getAdSlotSize(
    variables: AdSlotsWithDistinctAdSizesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<AdSlotsWithDistinctAdSizesQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: AdSlotsWithDistinctAdSizesDocument,
        variables,
        context,
      });
      return response;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }
}
