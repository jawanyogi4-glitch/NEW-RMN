import {
  AudiexEmbedUrlResponse,
  AudiexFirstPartyAudienceInput,
  AudiexFirstPartyAudienceResponse,
  GetEmbedUrlDocument,
  GetFirstPartyAudienceDocument,
} from 'types';
import GRAPHQL_CLIENT from '@/services/network/graphql.service';
import logger from '@/common/logger';
import { AdvanceApolloContext } from '@/index';

export default class AudiexService {
  async getEmbedURL(context?: AdvanceApolloContext): Promise<AudiexEmbedUrlResponse | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetEmbedUrlDocument,
        context,
      });
      return response.data?.getEmbedURL;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getFirstPartyAudience(
    input: AudiexFirstPartyAudienceInput,
    context?: AdvanceApolloContext,
  ): Promise<AudiexFirstPartyAudienceResponse[] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetFirstPartyAudienceDocument,
        variables: { input },
        context,
      });
      return response.data?.getFirstPartyAudience ?? undefined;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }
}
