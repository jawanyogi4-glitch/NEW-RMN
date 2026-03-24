import { FetchResult } from '@apollo/client';
import {
  MarkReleaseNotesAsReadDocument,
  MarkReleaseNotesAsReadMutation,
  MarkReleaseNotesAsReadMutationVariables,
} from 'types';
import { DATE_FORMAT } from '@/common/constants';
import logger from '@/common/logger';
import DateTimeParser from '@/lib/date-time-parser';
import { ReleaseNote } from '@/types/release-notes';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class ReleaseNotesService {
  async getReleaseNotes(releaseUrl: string) {
    try {
      const response: { release_notes: Array<ReleaseNote> } = await (await fetch(releaseUrl)).json();
      const sortedNotes = response?.release_notes.sort((a, b) => {
        const dateA = DateTimeParser(a.date, DATE_FORMAT.DD_MM_YYYY).valueOf();
        const dateB = DateTimeParser(b.date, DATE_FORMAT.DD_MM_YYYY).valueOf();
        return dateB - dateA;
      });
      return sortedNotes;
    } catch (error) {
      logger.error(error);
      return [];
    }
  }

  async markReleaseNotesAsRead(
    variables: MarkReleaseNotesAsReadMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<FetchResult<MarkReleaseNotesAsReadMutation>> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: MarkReleaseNotesAsReadDocument,
        variables,
        context,
      });
      return response;
    } catch (err) {
      logger.error('Error while marking the release notes as read');
      logger.error(err);
      throw err;
    }
  }
}
