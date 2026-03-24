import { useEffect, useState } from 'react';
import { useFormik } from 'formik';
import { Campaign, CopyAdItemAdvanceInput, CopyCampaignDetailAdvanceInput } from 'types';
import { Dialog } from '@/lib/material-ui';
import CampaignService from '@/services/campaign/campaign.service';
import { showAlert } from '@/redux/actions';
import DuplicateCampaignConfiguration from '../components/duplicate-campaign-configuration/duplicate-campaign-configuration.component';
import DuplicateCampaignItemSelection from '../components/duplicate-campaign-item-selection/duplicate-campaign-item-selection.component';
import DuplicateItemConfiguration from '../../common/duplicate-item-configuration/duplicate-item-configuration.component';
import { getDuplicateNameWithSuffix } from '../helper/duplicate-campaign.helper';

interface IDuplicateCampaign {
  isVisible: boolean;
  campaign?: Campaign;
  handleDuplicateComplete: (campaignId: string) => void;
  handleDialogClose: () => void;
}

const DuplicateCampaign: React.FC<IDuplicateCampaign> = props => {
  const { isVisible, campaign, handleDialogClose, handleDuplicateComplete } = props;

  const [visibleDialog, setVisibleDialog] = useState<
    'campaign-configuration' | 'item-selection' | 'ad-item-configuration' | undefined
  >(undefined);

  useEffect(() => {
    if (isVisible && !visibleDialog) {
      setVisibleDialog('campaign-configuration');
    }
  }, [isVisible]);

  const onSubmit = async (values: CopyCampaignDetailAdvanceInput) => {
    const response = await new CampaignService().copyCampaignAdvance({
      copyCampaignAdvanceInput: {
        campaign: values,
      },
    });
    if (response?.copyCampaignAdvance?.id) {
      showAlert({ title: 'Campaign Copied Successfully !', variant: 'success' });
      setVisibleDialog(undefined);
      handleDuplicateComplete(response.copyCampaignAdvance.id);
    }
  };

  const { values, setValues, setFieldValue, handleSubmit, resetForm } = useFormik<CopyCampaignDetailAdvanceInput>({
    enableReinitialize: true,
    initialValues: {
      id: campaign?.id ?? '',
      name: getDuplicateNameWithSuffix(campaign?.name),
      targetAdvertiserId: campaign?.advertiserId ?? '',
    },
    onSubmit,
  });

  const handleCloseClick = () => {
    resetForm();
    setVisibleDialog(undefined);
    handleDialogClose();
  };

  const handleBackClick = () => {
    if (visibleDialog === 'item-selection') {
      setVisibleDialog('campaign-configuration');
      return;
    }
    if (visibleDialog === 'ad-item-configuration') {
      setVisibleDialog('item-selection');
      return;
    }
  };

  const handleConfigSave = ({ name, advertiserId }: Record<'name' | 'advertiserId' | 'advertiserName', string>) => {
    setValues(prev => ({
      ...prev,
      name,
      targetAdvertiserId: advertiserId,
    }));
    setVisibleDialog('item-selection');
  };

  const handleItemSelection = (entities: CopyAdItemAdvanceInput[]) => {
    setFieldValue('adItems', entities);
    setVisibleDialog('ad-item-configuration');
  };

  const handleItemConfiguration = (entities: CopyAdItemAdvanceInput[]) => {
    setFieldValue('adItems', entities);
    handleSubmit();
  };

  return (
    <>
      <Dialog open={visibleDialog === 'campaign-configuration'} fullWidth maxWidth="md">
        <DuplicateCampaignConfiguration
          values={{
            name: values.name,
            advertiserId: values.targetAdvertiserId,
            advertiserName: campaign?.advertiserName ?? '',
          }}
          handleClose={handleCloseClick}
          handleNext={handleConfigSave}
        />
      </Dialog>
      <Dialog open={visibleDialog === 'item-selection'} fullWidth maxWidth="md">
        <DuplicateCampaignItemSelection
          campaignId={values.id}
          isSameAdvertiser={campaign?.advertiserId === values.targetAdvertiserId}
          initialCheckedItems={values.adItems ?? []}
          counts={{
            adItem: campaign?.adItemCounts,
            creative: campaign?.creativeCounts,
          }}
          handleBack={handleBackClick}
          handleClose={handleCloseClick}
          handleNext={handleItemSelection}
        />
      </Dialog>
      <Dialog open={visibleDialog === 'ad-item-configuration'} fullWidth maxWidth="lg">
        <DuplicateItemConfiguration
          items={values.adItems ?? []}
          handleBack={handleBackClick}
          handleClose={handleCloseClick}
          handleNext={handleItemConfiguration}
        />
      </Dialog>
    </>
  );
};

export default DuplicateCampaign;
