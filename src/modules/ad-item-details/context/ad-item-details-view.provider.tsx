import React, { PropsWithChildren, useEffect, useMemo, useRef, useState } from 'react';
import { FetchResult } from '@apollo/client';
import useSWR, { KeyedMutator } from 'swr';
import { AdItem, AdItemByIdQuery, WarningType } from 'types';
import { useRouter } from 'next/router';
import AdItemService from '@/services/ad-item/ad-item.service';
import { Drawer } from '@/lib/material-ui';
import CreativeDetailsDrawer from '@/modules/creatives/container/creative-details-drawer.container';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import { useAdItemActionsHelper } from '../helper/ad-item-actions.helper';

type TAdItemDetailsContext = {
  adItem?: AdItem;
  isLoading?: boolean;
  warnings?: Array<WarningType>;
  canEditAdItem?: boolean;
  canAddCreative: boolean;
  refetchAdItemDetails: KeyedMutator<FetchResult<AdItemByIdQuery> | undefined>;
  showCreativeDetails: (creativeId: string) => void;
  clearWarning: (warningId: string) => void;
};

export const AdItemDetailsContext = React.createContext<TAdItemDetailsContext>({
  canAddCreative: false,
  canEditAdItem: false,
  clearWarning: () => {},
  showCreativeDetails: () => {},
  refetchAdItemDetails: async () => undefined,
});

const AdItemDetailsViewProvider: React.FC<PropsWithChildren<{ id: string }>> = props => {
  const { children, id } = props;
  const router = useRouter();
  const { query } = router;
  const creativeId = query.creativeId as string;
  const adItemService = useMemo(() => new AdItemService(), []);
  const { setChatContext } = useChatAgent();
  const [warnings, setWarnings] = useState<Array<WarningType>>([]);
  const [isCreativeDrawerVisible, setIsCreativeDrawerVisible] = useState<boolean>(false);
  const selectedCreative = useRef<string>();

  const { data, isLoading, isValidating, mutate } = useSWR(
    { id },
    payload => (payload.id ? adItemService.getAdItemById({ id: payload.id }, { silent: true }) : undefined),
    {
      onSuccess: response => {
        setWarnings((response?.data?.adItemById?.warnings as WarningType[]) ?? []);
        setChatContext({
          id: response?.data?.adItemById?.id ?? '',
          name: response?.data?.adItemById?.name ?? '',
          type: AgentContextType.AD_ITEM,
        });
      },
    },
  );

  const { canEditAdItem, canAddCreative } = useAdItemActionsHelper(data?.data?.adItemById);

  useEffect(() => {
    if (creativeId) {
      selectedCreative.current = creativeId;
      setIsCreativeDrawerVisible(true);
    }
  }, [creativeId]);

  const handleDrawerClose = () => {
    if (creativeId) {
      router.replace({ pathname: router.pathname, query: { id } });
    }
    setIsCreativeDrawerVisible(false);
  };

  const showCreativeDetails = (creativeId: string) => {
    selectedCreative.current = creativeId;
    setIsCreativeDrawerVisible(true);
  };

  const clearWarning = (warningId: string) => setWarnings(prev => prev.filter(prevItem => prevItem !== warningId));

  return (
    <AdItemDetailsContext.Provider
      value={{
        adItem: data?.data?.adItemById as AdItem,
        isLoading: isLoading || isValidating,
        warnings,
        canEditAdItem,
        canAddCreative,
        clearWarning,
        showCreativeDetails,
        refetchAdItemDetails: mutate,
      }}
    >
      {children}
      <Drawer anchor="right" onClose={handleDrawerClose} open={isCreativeDrawerVisible}>
        <CreativeDetailsDrawer
          creativeId={selectedCreative.current as string}
          campaignId={data?.data?.adItemById?.campaignId as string}
          handleCloseDrawer={handleDrawerClose}
        />
      </Drawer>
    </AdItemDetailsContext.Provider>
  );
};

export default AdItemDetailsViewProvider;
