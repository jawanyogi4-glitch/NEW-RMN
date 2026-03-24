import { createContext, PropsWithChildren, RefObject, useContext, useRef } from 'react';

type TSocialCreativeFormStatus = {
  isEditMode: boolean;
  isViewMode: boolean;
  // isActiveOrDraft?: boolean;
  layoutRef?: RefObject<HTMLDivElement>;
};

const CreativeFormStatusContext = createContext<TSocialCreativeFormStatus>({
  isEditMode: false,
  isViewMode: false,
  // isActiveOrDraft: true,
});

const SocialCreativeFormStatusProvider: React.FC<PropsWithChildren<{ value: TSocialCreativeFormStatus }>> = ({
  children,
  value,
}) => {
  const layoutRef = useRef<HTMLDivElement>(null);
  return (
    <CreativeFormStatusContext.Provider value={{ ...value, layoutRef }}>{children}</CreativeFormStatusContext.Provider>
  );
};

const useSocialCreativeFormStatus = () => useContext(CreativeFormStatusContext);

export { SocialCreativeFormStatusProvider, useSocialCreativeFormStatus };
