import { createContext, PropsWithChildren, useContext } from 'react';

type TAdItemStepper = {
  currentStepKey: string;
  currentSubStepKey: string;
  setCurrentSubStepKey: (subStepKey: string) => void;
};

const AdItemStepperContext = createContext<TAdItemStepper>({
  currentStepKey: '',
  currentSubStepKey: '',
  setCurrentSubStepKey: () => {},
});

const AdItemFormStepperStatusProvider: React.FC<PropsWithChildren<{ value: TAdItemStepper }>> = ({
  children,
  value,
}) => {
  return <AdItemStepperContext.Provider value={value}>{children}</AdItemStepperContext.Provider>;
};

const useAdItemStepper = () => useContext(AdItemStepperContext);

export { AdItemFormStepperStatusProvider, useAdItemStepper };
