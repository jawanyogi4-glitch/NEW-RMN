import { createContext, PropsWithChildren, RefObject, useContext, useRef } from 'react';

type TSocialCampaignFormStatus = {
  isEditMode: boolean;
  isViewMode: boolean;
  isActive?: boolean;
  isActiveOrDraft?: boolean;
  layoutRef?: RefObject<HTMLDivElement>;
};

const SocialCampaignFormStatusContext = createContext<TSocialCampaignFormStatus>({
  isEditMode: false,
  isViewMode: false,
  isActiveOrDraft: true,
});

const SocialCampaignFormStatusProvider: React.FC<PropsWithChildren<{ value: TSocialCampaignFormStatus }>> = ({
  children,
  value,
}) => {
  const layoutRef = useRef<HTMLDivElement>(null);
  return (
    <SocialCampaignFormStatusContext.Provider value={{ ...value, layoutRef }}>
      {children}
    </SocialCampaignFormStatusContext.Provider>
  );
};

const useSocialCampaignFormStatus = () => useContext(SocialCampaignFormStatusContext);

export { SocialCampaignFormStatusProvider, useSocialCampaignFormStatus };
