import {
  ApproveOffsiteChangeRequestDocument,
  ApproveOffsiteChangeRequestMutation,
  ApproveOffsiteChangeRequestMutationVariables,
  CreateOffsiteChangeRequestDocument,
  CreateOffsiteChangeRequestMutation,
  CreateOffsiteChangeRequestMutationVariables,
  GetUnifiedCampaignHierarchyDocument,
  GetUnifiedCampaignHierarchyQuery,
  GetUnifiedCampaignHierarchyQueryVariables,
} from 'types';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class OffsiteChangeRequestService {
  async createOffsiteChangeRequest(
    option: CreateOffsiteChangeRequestMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<CreateOffsiteChangeRequestMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateOffsiteChangeRequestDocument,
        variables: {
          changeRequest: option.changeRequest,
        },
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async approveOffsiteChangeRequest(
    option: ApproveOffsiteChangeRequestMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<ApproveOffsiteChangeRequestMutation | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ApproveOffsiteChangeRequestDocument,
        variables: {
          id: option.id,
          changeRequest: option.changeRequest,
        },
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteCampaignHierarchy(
    option: GetUnifiedCampaignHierarchyQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetUnifiedCampaignHierarchyQuery | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedCampaignHierarchyDocument,
        variables: {
          id: option.id,
        },
        context,
      });
      return response.data;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedCampaignHierarchy(
    option: GetUnifiedCampaignHierarchyQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetUnifiedCampaignHierarchyQuery['getUnifiedCampaignHierarchy'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedCampaignHierarchyDocument,
        variables: {
          id: option.id,
        },
        context,
      });
      return response.data?.getUnifiedCampaignHierarchy;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
}
