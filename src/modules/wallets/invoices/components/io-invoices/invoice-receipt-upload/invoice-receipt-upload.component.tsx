import { useMemo, useRef, useState } from 'react';
import { Checkbox, FileUploadDropzone } from 'carter-dsl';
import { CarterDialog, useDialogActions } from '@/components/carter-dialog';
import useFileUploadHelper from '@/common/hooks/file-upload-helper.hook';
import { parseFileName } from '@/common/helpers';
import styles from './invoice-receipt-upload.module.scss';

const CONFIRM_ACTION_ID = 'confirm-btn';

type InvoiceReceiptUploadProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: (receiptUrl: string) => void;
};

type InvoiceReceiptUploadContentProps = {
  onConfirm: (receiptUrl: string) => void;
};

const InvoiceReceiptUploadContent = ({ onConfirm }: InvoiceReceiptUploadContentProps) => {
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [markAsPaid, setMarkAsPaid] = useState<boolean>(false);
  const receiptUrlRef = useRef<string | null>(null);
  const { uploadFiles, isLoading } = useFileUploadHelper();
  const { updateAction } = useDialogActions();

  const handleUploadReceipt = async (file: Array<File>) => {
    const result = await uploadFiles(file);
    if (result.urls[0]) {
      receiptUrlRef.current = result.urls[0];
      setReceiptUrl(result.urls[0]);
    }
  };

  const fileName = useMemo(() => {
    if (!receiptUrl) return '';
    return parseFileName(receiptUrl);
  }, [receiptUrl]);

  const handleRemoveReceipt = () => {
    setMarkAsPaid(false);
    receiptUrlRef.current = null;
    setReceiptUrl(null);
    updateAction(CONFIRM_ACTION_ID, { disabled: true, onClick: undefined });
  };

  const handleMarkAsPaidChange = (checked: boolean) => {
    setMarkAsPaid(checked);
    updateAction(CONFIRM_ACTION_ID, {
      disabled: !checked || !receiptUrlRef.current,
      onClick:
        checked && receiptUrlRef.current
          ? () => {
              const url = receiptUrlRef.current;
              if (url) onConfirm(url);
            }
          : undefined,
    });
  };

  return (
    <div className={styles.container}>
      <FileUploadDropzone
        accept=".pdf,.docx,.doc"
        files={receiptUrl ? [{ url: receiptUrl, id: fileName, name: fileName }] : []}
        label={{ label: 'Upload receipt', description: 'Supports .PDF or .word formats' }}
        onFileSelect={handleUploadReceipt}
        onRemoveFile={handleRemoveReceipt}
        disabled={isLoading}
      />
      <Checkbox
        label="Mark as paid"
        size="medium"
        description={
          receiptUrl ? 'This will mark wallet as paid and save the receipt.' : 'Upload a receipt first to enable'
        }
        disabled={!receiptUrl}
        checked={markAsPaid}
        onCheckedChange={handleMarkAsPaidChange}
      />
    </div>
  );
};

const InvoiceReceiptUpload = ({ open, onClose, onConfirm }: InvoiceReceiptUploadProps) => {
  return (
    <CarterDialog
      open={open}
      onClose={onClose}
      width="lg"
      title="Upload receipt & mark as paid"
      description="Upload proof of payment, then confirm to mark this wallet as paid."
      closeOnAction={false}
      actions={[
        {
          children: 'Confirm',
          variant: 'primary',
          id: CONFIRM_ACTION_ID,
          disabled: true,
        },
      ]}
    >
      <InvoiceReceiptUploadContent onConfirm={onConfirm} />
    </CarterDialog>
  );
};

export default InvoiceReceiptUpload;
