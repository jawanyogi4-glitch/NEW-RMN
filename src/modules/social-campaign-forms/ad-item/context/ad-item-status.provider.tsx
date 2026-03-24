import { createContext, PropsWithChildren, RefObject, useContext, useRef } from 'react';

type TAdItemFormStatus = {
  isEditMode: boolean;
  isViewMode: boolean;
  isActiveOrDraft?: boolean;
  layoutRef?: RefObject<HTMLDivElement>;
};

const AdItemFormStatusContext = createContext<TAdItemFormStatus>({
  isEditMode: false,
  isViewMode: false,
  isActiveOrDraft: true,
});

const AdItemFormStatusProvider: React.FC<PropsWithChildren<{ value: TAdItemFormStatus }>> = ({ children, value }) => {
  const layoutRef = useRef<HTMLDivElement>(null);
  return (
    <AdItemFormStatusContext.Provider value={{ ...value, layoutRef }}>{children}</AdItemFormStatusContext.Provider>
  );
};

const useAdItemFormStatus = () => useContext(AdItemFormStatusContext);

export { AdItemFormStatusProvider, useAdItemFormStatus };
