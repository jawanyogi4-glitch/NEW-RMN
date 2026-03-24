import { createContext, PropsWithChildren, RefObject, useContext, useRef } from 'react';
import { AdItem, Maybe } from 'types';

type TAdItemFormStatus = {
  prevData?: Maybe<AdItem>;
  isEditMode: boolean;
  isViewMode: boolean;
  isActive?: boolean;
  isActiveOrDraft?: boolean;
  layoutRef?: RefObject<HTMLFormElement>;
};

const AdItemFormStatusContext = createContext<TAdItemFormStatus>({
  isEditMode: false,
  isViewMode: false,
  isActiveOrDraft: true,
});

const AdItemFormStatusProvider: React.FC<PropsWithChildren<{ value: TAdItemFormStatus }>> = ({ children, value }) => {
  const layoutRef = useRef<HTMLFormElement>(null);
  return (
    <AdItemFormStatusContext.Provider value={{ ...value, layoutRef }}>{children}</AdItemFormStatusContext.Provider>
  );
};

const useAdItemFormStatus = () => useContext(AdItemFormStatusContext);

export { AdItemFormStatusProvider, useAdItemFormStatus };
