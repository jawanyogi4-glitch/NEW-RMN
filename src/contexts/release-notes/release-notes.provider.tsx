import React, { PropsWithChildren, createContext, useMemo, useState } from 'react';
import useSWR from 'swr';
import { Maybe } from 'types';
import { Dialog } from '@/lib/material-ui';
import ReleaseNotesDialog from '@/components/release-notes-dialog/release-notes-dialog.component';
import ReleaseNotesService from '@/services/release-notes/release-notes.service';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { isVersionGreater } from '@/common/helpers';
import logger from '@/common/logger';
import { ReleaseNote } from '@/types/release-notes';
import useConfigs from '../app-configs/app-configs.hooks';
import useUser from '../user-data/user-data.hook';

type TReleaseNotesContext = {
  showReleaseNotes: () => void;
  releaseCount: number;
};

export const ReleaseNotesContext = createContext<TReleaseNotesContext>({
  releaseCount: 0,
  showReleaseNotes: () => {},
});

const ReleaseNotesProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [isDialogVisible, setIsDialogVisible] = useState(false);
  const { enableReleaseNotes } = useFeatureFlag();
  const [releaseCount, setReleaseCount] = useState(0);
  const { releaseNotes } = useConfigs();
  const { user } = useUser();
  const lastReadVersion = user?.lastReadReleaseNotesVersion;

  const releaseNotesService = useMemo(() => new ReleaseNotesService(), []);

  const calculateUnreadCount = (releaseNotes: ReleaseNote[] | undefined, lastReadVersion?: Maybe<string>): number => {
    if (!releaseNotes || releaseNotes.length === 0) return 0;

    // If user has never read any release notes, all are unread
    if (!lastReadVersion) return releaseNotes.length;

    // Count notes with versions greater than lastReadVersion
    return releaseNotes.filter(note => isVersionGreater(note.version, lastReadVersion)).length;
  };

  const { data: notes } = useSWR(
    { releaseNotes, enableReleaseNotes, setReleaseCount, lastReadVersion: lastReadVersion },
    payload =>
      payload.releaseNotes && payload.enableReleaseNotes
        ? releaseNotesService.getReleaseNotes(payload.releaseNotes)
        : undefined,
    {
      onSuccess: response => {
        const count = calculateUnreadCount(response, lastReadVersion);
        setReleaseCount(count);
      },
    },
  );

  const markVersionAsRead = async () => {
    try {
      // 0th position because versions are sorted by date at service layer
      const latestVersion = notes?.[0].version;
      if (latestVersion && latestVersion !== lastReadVersion && isVersionGreater(latestVersion, lastReadVersion)) {
        await releaseNotesService.markReleaseNotesAsRead({ version: latestVersion }, { silent: true });
        setReleaseCount(0);
      }
    } catch (error) {
      logger.error('Error marking release notes as read:', error);
    }
  };

  const showReleaseNotes = () => setIsDialogVisible(true);
  const handleDialogClose = () => setIsDialogVisible(false);

  const contextValue = useMemo(
    () => ({
      releaseCount,
      showReleaseNotes,
    }),
    [releaseCount],
  );

  return (
    <ReleaseNotesContext.Provider value={contextValue}>
      <Dialog open={isDialogVisible} maxWidth="md" onClose={handleDialogClose}>
        <ReleaseNotesDialog notes={notes} handleClose={handleDialogClose} markVersionAsRead={markVersionAsRead} />
      </Dialog>
      {children}
    </ReleaseNotesContext.Provider>
  );
};

export default ReleaseNotesProvider;
