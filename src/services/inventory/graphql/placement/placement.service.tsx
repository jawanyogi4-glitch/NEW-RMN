import { FetchResult } from '@apollo/client';
import {
  CreatePlacementDocument,
  CreatePlacementMutation,
  CreatePlacementMutationVariables,
  GetAllPlacementsDocument,
  GetPlacementByIdDocument,
  GetPlacementByIdQuery,
  GetPlacementsByIdsDocument,
  GetPlacementsByIdsQuery,
  PlacementFilters,
  PlacementResponse,
  UpdatePlacementDocument,
  UpdatePlacementMutation,
  UpdatePlacementMutationVariables,
} from 'types';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '@/services/network/graphql.service';
import { AdvanceApolloContext } from '@/index';

interface GetAllPlacements {
  page?: number;
  pageSize?: number;
  filters?: PlacementFilters;
}

export default class PlacementService {
  async getPlacements(options?: GetAllPlacements, context?: AdvanceApolloContext): Promise<PlacementResponse> {
    try {
      const { page = 1, pageSize = 500, filters }: any = options || {};
      const response = await GRAPHQL_CLIENT.query({
        query: GetAllPlacementsDocument,
        variables: {
          page,
          pageSize,
          filters,
        },
        context,
      });
      return response.data.placements;
    } catch (err) {
      logger.error('Error while fetching all placements');
      logger.error(err);
      throw err;
    }
  }

  async getPlacementById(id: string): Promise<GetPlacementByIdQuery> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetPlacementByIdDocument,
        variables: {
          id,
        },
      });
      return response.data;
    } catch (err) {
      logger.error('Error while fetching placement', err);
      throw err;
    }
  }

  async getPlacementsByIds(ids: string[], context?: AdvanceApolloContext): Promise<FetchResult<GetPlacementsByIdsQuery>> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetPlacementsByIdsDocument,
        variables: {
          ids,
        },
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching placements by ids', err);
      throw err;
    }
  }

  async createPlacement(
    variables: CreatePlacementMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<CreatePlacementMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreatePlacementDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while creating placement');
      logger.error(error);
      return undefined;
    }
  }

  async updatePlacement(
    variables: UpdatePlacementMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdatePlacementMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdatePlacementDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while updating placement', error);
      return undefined;
    }
  }
}
