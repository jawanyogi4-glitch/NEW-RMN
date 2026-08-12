import {
  DspEntityUpdateResult,
  GetMediaPlanEntityForEditDocument,
  GetMediaPlanEntityForEditQueryVariables,
  Maybe,
  MediaPlanEntityEditResponse,
  UpdateMediaPlanAdItemDocument,
  UpdateMediaPlanAdItemMutationVariables,
  UpdateMediaPlanCampaignDocument,
  UpdateMediaPlanCampaignMutationVariables,
  UpdateMediaPlanCreativeDocument,
  UpdateMediaPlanCreativeMutationVariables,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class OffsiteEntityService {
  async getMediaPlanEntityForEdit(
    variables: GetMediaPlanEntityForEditQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<MediaPlanEntityEditResponse> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetMediaPlanEntityForEditDocument,
        variables,
        context,
      });
      const entity = response.data?.getMediaPlanEntityForEdit;
      if (!entity) {
        return undefined;
      }
      return {
        ...entity,
        translations: entity.translations?.map(translation => ({
          ...translation,
          overrideCanEditAll: false,
        })),
      };
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateMediaPlanCampaign(
    variables: UpdateMediaPlanCampaignMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<DspEntityUpdateResult | undefined | null> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateMediaPlanCampaignDocument,
        variables,
        context,
      });
      return response.data?.updateMediaPlanCampaign;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateMediaPlanAdItem(
    variables: UpdateMediaPlanAdItemMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<DspEntityUpdateResult> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateMediaPlanAdItemDocument,
        variables,
        context,
      });
      return response.data?.updateMediaPlanAdItem;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateMediaPlanCreative(
    variables: UpdateMediaPlanCreativeMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<Maybe<DspEntityUpdateResult> | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateMediaPlanCreativeDocument,
        variables,
        context,
      });
      return response.data?.updateMediaPlanCreative;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
}
