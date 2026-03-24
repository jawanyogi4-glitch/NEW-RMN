import { useRouter } from 'next/router';
import React, { PropsWithChildren, useContext, useMemo } from 'react';
import useSWR from 'swr';
import { UnifiedCreative } from 'types';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';

type TCreativeContext = {
  creative?: UnifiedCreative;
  isLoading?: boolean;
};

const CreativeContext = React.createContext<TCreativeContext>({});

const SocialCreativeDetailsProvider: React.FC<PropsWithChildren> = props => {
  const { children } = props;
  const router = useRouter();
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);

  const creativeId = router.query.creativeId as string;
  const adAccountId = router.query.adAccountId as string;
  const { data, isLoading, isValidating } = useSWR({ id: creativeId, adAccountId }, payload =>
    payload.id ? creativeService.getUnifiedCreativeById({ id: payload.id }) : undefined,
  );

  return (
    <CreativeContext.Provider
      value={{
        creative: data as UnifiedCreative,
        isLoading: isLoading || isValidating,
      }}
    >
      {children}
    </CreativeContext.Provider>
  );
};

export const useCreativeDetails = () => useContext(CreativeContext);

export default SocialCreativeDetailsProvider;
