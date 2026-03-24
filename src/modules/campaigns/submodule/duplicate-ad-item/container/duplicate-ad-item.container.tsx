import { useEffect, useState } from 'react';
import { AdItem, CopyAdItemAdvanceInput, CopyCreativeAdvanceInput } from 'types';
import { useFormik } from 'formik';
import { Dialog } from '@/lib/material-ui';
import AdItemService from '@/services/ad-item/ad-item.service';
import { showAlert } from '@/redux/actions';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import DuplicateItemConfiguration from '../../common/duplicate-item-configuration/duplicate-item-configuration.component';
import { getDuplicateNameWithSuffix } from '../../duplicate-campaign/helper/duplicate-campaign.helper';
import DuplicateAdItemSelection from './components/duplicate-ad-item-selection/duplicate-ad-item-selection.component';

type TDuplicateAdItem = {
  isVisible: boolean;
  adItem?: AdItem;
  handleDialogClose: () => void;
  handleDialogApply: (adItemId: string) => void;
};

const DuplicateAdItem: React.FC<TDuplicateAdItem> = props => {
  const { adItem, isVisible, handleDialogClose, handleDialogApply } = props;
  const { timeZone } = useAccount();
  const [visibleDialog, setVisibleDialog] = useState<'item-selection' | 'item-configuration' | undefined>(undefined);

  useEffect(() => {
    if (isVisible && !visibleDialog) {
      setVisibleDialog('item-selection');
    }
  }, [isVisible]);

  const onSubmit = async (copyAdItemAdvanceInput: CopyAdItemAdvanceInput) => {
    const response = await new AdItemService().copyAdItemAdvance({
      copyAdItemAdvanceInput,
    });
    if (response?.copyAdItemAdvance?.id) {
      showAlert({ title: 'Ad Item Copied Successfully !', variant: 'success' });
      setVisibleDialog(undefined);
      handleDialogApply(response.copyAdItemAdvance.id);
    }
  };

  const { values, setValues, setFieldValue, handleSubmit, resetForm } = useFormik<CopyAdItemAdvanceInput>({
    enableReinitialize: true,
    initialValues: {
      id: adItem?.id as string,
      name: getDuplicateNameWithSuffix(adItem?.name),
      startDate: adItem?.startDate,
      endDate: DateUtils.isEOD(adItem?.endDate, timeZone)
        ? adItem?.endDate
        : DateTimeParser.utc(adItem?.endDate).add(1, 'second'),
      creatives: [],
    },
    onSubmit,
  });

  const handleCancelClick = () => {
    resetForm();
    setVisibleDialog(undefined);
    handleDialogClose();
  };

  const handleBackClick = () => {
    if (visibleDialog === 'item-configuration') {
      setVisibleDialog('item-selection');
      return;
    }
  };

  const handleItemSelectionSave = (creatives: Array<CopyCreativeAdvanceInput>) => {
    setFieldValue('creatives', creatives);
    setVisibleDialog('item-configuration');
  };

  const handleItemConfiguration = (entity: CopyAdItemAdvanceInput[]) => {
    setValues(prev => ({ ...prev, ...(entity[0] ?? {}) }));
    handleSubmit();
  };

  return (
    <>
      <Dialog open={visibleDialog === 'item-selection'} fullWidth maxWidth="md">
        <DuplicateAdItemSelection
          adItem={adItem}
          adItemId={adItem?.id as string}
          adItemName={adItem?.name as string}
          initialSelection={values.creatives ?? []}
          handleClose={handleCancelClick}
          handleNext={handleItemSelectionSave}
        />
      </Dialog>
      <Dialog open={visibleDialog === 'item-configuration'} fullWidth maxWidth="lg">
        <DuplicateItemConfiguration
          items={[values]}
          duplicateFor="ad-item"
          handleBack={handleBackClick}
          handleClose={handleCancelClick}
          handleNext={handleItemConfiguration}
        />
      </Dialog>
    </>
  );
};

export default DuplicateAdItem;
