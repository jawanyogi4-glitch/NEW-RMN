import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/router';

const useTabChangeHelper = ({ defaultTab }: { defaultTab?: string } = {}) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentTab = (searchParams.get('tab') as string) || (defaultTab as string);

  const handleTabChange = (tab: string) => {
    const pathname = router.asPath.split('?')[0];
    router.push({
      pathname,
      query: {
        tab,
      },
    });
  };

  return { currentTab, handleTabChange };
};

export const useSubTabChangeHelper = (paramKey = 'subTab') => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentSubTab = searchParams.get(paramKey) as string;

  const handleSubTabChange = (subTab: string) => {
    router.push({
      pathname: router.pathname,
      query: {
        ...router.query,
        [paramKey]: subTab,
      },
    });
  };

  return { currentSubTab, handleSubTabChange };
};

export default useTabChangeHelper;
