import { useMemo } from 'react';
import StorageService from '@/services/storage/storage.service';
import useUser from '../user-data/user-data.hook';

const useOnboarding = () => {
  const { user } = useUser();
  const storageService = useMemo(() => new StorageService(), []);

  const tutorialShown = JSON.parse(storageService.getStorage('TUTORIAL_SHOWN_OR_SKIPPED', 'false'));

  return {
    isFirstLogin: user && user?.firstLoginTimestamp === user?.lastLoginTimestamp,
    isTutorialShown: tutorialShown,
    hasAcceptedTerms: user?.acceptedTermsAndConditions,
  };
};

export default useOnboarding;
