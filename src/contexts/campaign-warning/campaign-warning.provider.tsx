import React, { useState, useMemo, useCallback, PropsWithChildren } from 'react';
import { Dialog } from '@/lib/material-ui';
import CampaignReviewWarning from '@/modules/campaign-details/component/campaign-review-warning.component';

interface WarningDialogOptions {
  confirmHandler: () => void;
  rejectHandler?: () => void;
  description?: string;
}

interface DialogContextInterface {
  showConfirmationDialog: (props: WarningDialogOptions) => void;
}

export const CampaignWarningContext = React.createContext<DialogContextInterface>({
  showConfirmationDialog: () => {},
});

const CampaignWarningProvider: React.FC<PropsWithChildren<any>> = ({ children }) => {
  const [isEditWarningVisible, setIsEditWarningVisible] = useState<boolean>(false);
  const [dialog, setDialog] = useState<WarningDialogOptions>();

  const handleModalClose = () => {
    setIsEditWarningVisible(false);
    dialog?.rejectHandler?.();
  };

  const handleModalPositive = () => {
    setIsEditWarningVisible(false);
    dialog?.confirmHandler();
  };

  const showConfirmationDialog = useCallback((opt: WarningDialogOptions) => {
    setDialog(opt);
    setIsEditWarningVisible(true);
  }, []);

  const contextValue = useMemo(() => ({ showConfirmationDialog }), [showConfirmationDialog]);

  return (
    <CampaignWarningContext.Provider value={contextValue}>
      {children}
      <Dialog maxWidth="xs" fullWidth open={isEditWarningVisible} onClose={handleModalClose}>
        <CampaignReviewWarning
          description={dialog?.description}
          onCloseClick={handleModalClose}
          onProceedClick={handleModalPositive}
        />
      </Dialog>
    </CampaignWarningContext.Provider>
  );
};

export default CampaignWarningProvider;
