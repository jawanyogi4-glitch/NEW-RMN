import { useMemo } from 'react';
import useSWR from 'swr';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';

interface IUserPlatform {
  blockAPI?: boolean;
  silent?: boolean;
}

const usePlatform = (options: IUserPlatform = { blockAPI: false, silent: false }) => {
  const platformService = useMemo(() => new PlatformService(), []);

  const { data } = useSWR({ key: 'platform-list', blockAPI: options.blockAPI }, payload =>
    !payload.blockAPI ? platformService.getPlatforms({ silent: !!options.silent }) : undefined,
  );
  return data?.content.map(item => ({ label: item?.name ?? '', value: item?.id ?? '' })) ?? [];
};

export default usePlatform;
