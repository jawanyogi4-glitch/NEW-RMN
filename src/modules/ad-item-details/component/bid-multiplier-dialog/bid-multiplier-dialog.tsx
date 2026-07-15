import { Box, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { Button, CarterCheckbox, carterColors, Typography, DataTable } from 'shyftlabs-dsl';
import { Dialog } from '@/lib/material-ui';
import { CloseIcon, InfoIcon } from '@/lib/icons';
import { BidMultiplierDialogProps } from '../../types/bid-multiplier.types';
import styles from './bid-multiplier-dialog.module.scss';
import { useBidMultiplier } from './bid-multiplier.helper';

const BidMultiplierDialog = (props: BidMultiplierDialogProps) => {
  const { open, onClose } = props;

  const {
    isUnifiedMultiplier,
    handleUnifiedMultiplierChange,
    tableData,
    columns,
    unifiedInputValue,
    unifiedInputError,
    tableInputError,
    handleUnifiedValueChange,
    renderMultiplierInput,
    hasChanges,
    isTableValid,
    onApplyClick,
    isSubmitting,
    minMultiplierValue,
    maxMultiplierValue,
  } = useBidMultiplier(props);

  return (
    <Dialog
      open={open}
      maxWidth="lg"
      fullWidth
      scroll="paper"
      onClose={onClose}
      PaperProps={{ className: styles.dialog_paper }}
    >
      <DialogTitle className={styles.dialog_title}>
        <Box className={styles.title_content}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Modify Bid Multiplier
          </Typography>
          <CloseIcon size={20} className={styles.close_icon} onClick={onClose} />
        </Box>
      </DialogTitle>
      <DialogContent className={styles.dialog_content}>
        <Box className={styles.bid_header}>
          <div className={styles.left_section}>
            <CarterCheckbox
              label="Unified Bid Multiplier"
              checked={isUnifiedMultiplier}
              onChange={e => handleUnifiedMultiplierChange(e.target.checked)}
            />
            {isUnifiedMultiplier &&
              renderMultiplierInput(
                unifiedInputValue,
                handleUnifiedValueChange,
                unifiedInputError,
                false,
                styles.unifiedMultiplierInputWrapper,
              )}
          </div>
          <Box className={styles.right_section}>
            <Typography variant="body-regular" color={carterColors['text-800']}>
              <InfoIcon size={16} />
              {`Set the minimum to ${minMultiplierValue}x and the maximum up to ${maxMultiplierValue}x.`}
            </Typography>
          </Box>
        </Box>
        <Box className={styles.table_container}>
          <DataTable
            fixedColumns={{ left: 0, right: 0 }}
            hideFoundInfo
            data={tableData}
            columns={columns}
            enableColumnHiding={false}
            hidePagination
            pagination={{
              pageNo: 1,
              pageSize: tableData.length || 100,
              totalCount: tableData.length || 100,
            }}
          />
        </Box>
      </DialogContent>
      <DialogActions className={styles.dialog_actions}>
        <Box className={styles.error_container}>
          {!!(unifiedInputError ?? tableInputError) ? (
            <Box className={styles.error_message}>
              <InfoIcon size={16} color={carterColors['red-700']} />
              <Typography variant="caption-regular" color={carterColors['red-700']}>
                {unifiedInputError ?? tableInputError}
              </Typography>
            </Box>
          ) : null}
        </Box>
        <Box className={styles.button_container}>

          <Button label="Cancel" variant="text-only" onClick={onClose} disabled={isSubmitting} size="small" />
          <Button
            label="Apply Bid Multiplier"
            variant="primary"
            size="small"
            onClick={onApplyClick}
            disabled={!hasChanges || !isTableValid || isSubmitting}
          />
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default BidMultiplierDialog;
