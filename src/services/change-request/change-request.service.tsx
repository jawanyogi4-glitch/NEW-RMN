import {
  ApproveChangeRequestDocument,
  ApproveChangeRequestMutation,
  ApproveChangeRequestMutationVariables,
  ApproveChangeRequestUnderReviewDocument,
  ApproveChangeRequestUnderReviewMutation,
  ApproveChangeRequestUnderReviewMutationVariables,
  ChangeRequestByIdDocument,
  ChangeRequestByIdQuery,
  ChangeRequestComparisonDocument,
  ChangeRequestComparisonQuery,
  ChangeRequestComparisonQueryVariables,
  ChangeRequestCountDocument,
  ChangeRequestCountQuery,
  ChangeRequestCountQueryVariables,
  ChangeRequestsDocument,
  ChangeRequestsQuery,
  ChangeRequestsQueryVariables,
  CreateChangeRequestDocument,
  CreateChangeRequestMutation,
  CreateChangeRequestMutationVariables,
  Maybe,
} from 'types';
import { FetchResult } from '@apollo/client';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class ChangeRequestService {
  async getAllChangeRequests(
    options: ChangeRequestsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<ChangeRequestsQuery> | undefined> {
    try {
      const { page, pageSize, filters, sort } = options;
      const response = await GRAPHQL_CLIENT.query({
        query: ChangeRequestsDocument,
        variables: {
          page,
          pageSize,
          filters: {
            ...filters,
            archived: false,
          },
          sort,
        },
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching change requests', err);
      return undefined;
    }
  }

  async getArchivedRequests(
    options: ChangeRequestsQueryVariables,
  ): Promise<FetchResult<ChangeRequestsQuery> | undefined> {
    try {
      const { page, pageSize, filters, sort } = options;
      const response = await GRAPHQL_CLIENT.query({
        query: ChangeRequestsDocument,
        variables: {
          page,
          pageSize,
          filters: {
            ...filters,
            archived: true,
          },
          sort,
        },
      });
      return response;
    } catch (err) {
      logger.error('Error while fetching change requests', err);
      return undefined;
    }
  }

  async getChangeRequestById(id: string): Promise<FetchResult<ChangeRequestByIdQuery> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: ChangeRequestByIdDocument,
        variables: {
          id,
        },
      });
      return response;
    } catch (error) {
      logger.error('Error while fetching change requests', error);
      return undefined;
    }
  }

  async getChangeRequestCount(
    variables: ChangeRequestCountQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<ChangeRequestCountQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: ChangeRequestCountDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getChangeRequestComparison(
    variables: ChangeRequestComparisonQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<ChangeRequestComparisonQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: ChangeRequestComparisonDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching change request comparison', error);
      return undefined;
    }
  }

  async approveChangeRequest(
    variables: ApproveChangeRequestMutationVariables,
  ): Promise<ApproveChangeRequestMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ApproveChangeRequestDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while approving change request', error);
      return undefined;
    }
  }

  async approveChangeRequestUnderReview(
    variables: ApproveChangeRequestUnderReviewMutationVariables,
  ): Promise<Maybe<ApproveChangeRequestUnderReviewMutation> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ApproveChangeRequestUnderReviewDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while approving dynamic change request', error);
      return undefined;
    }
  }

  async createChangeRequest(
    variables: CreateChangeRequestMutationVariables,
  ): Promise<CreateChangeRequestMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateChangeRequestDocument,
        variables,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
}
