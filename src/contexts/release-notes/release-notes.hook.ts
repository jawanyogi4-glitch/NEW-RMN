import { useContext } from 'react';
import { ReleaseNotesContext } from './release-notes.provider';

const useReleaseNotes = () => useContext(ReleaseNotesContext);

export default useReleaseNotes;
