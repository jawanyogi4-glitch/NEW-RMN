import { useEffect, useMemo, useState } from 'react';
import { SlotType } from 'types';
import { Button, CarterInput, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import useUser from '@/contexts/user-data/user-data.hook';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { CloseIcon } from '@/lib/icons';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import styles from '../styles/placement-drawer.module.scss';
import { PlacementFormProps } from '../interface/inventory';
import { getPlatformsWithAssets, getSlotTypesWithAssets } from '../helpers/ad-unit-list.helper';
import InventoryRadioGroup from './inventory-radio-group/inventory-radioGroup.component';

interface IPlacementDrawerProps {
  handleClose: () => void;
  slotType?: SlotType;
  platformId?: string;
}

const PlacementDrawer: React.FC<IPlacementDrawerProps> = props => {
  const { handleClose, slotType, platformId } = props;
  const { showAlert } = useAlert();
  const { adAssets, platformsImgAsset } = useConfigs();
  const { user } = useUser();
  const adSlotOptions = getSlotTypesWithAssets({ adAssets });
  const placementService = useMemo(() => new PlacementService(), []);
  const platformService = useMemo(() => new PlatformService(), []);
  const [formFilled, setFormFilled] = useState(true);
  const [addPlacementForm, setAddPlacementForm] = useState<PlacementFormProps>({
    name: '',
    platformId: platformId ?? '',
    slotType: slotType ?? '',
  });

  const { data: platformListResponse } = useSWR({ key: 'platform-list-placement-drawer' }, () =>
    platformService.getPlatforms(),
  );

  const platformList = getPlatformsWithAssets({
    platformList: platformListResponse?.content ?? [],
    assets: platformsImgAsset,
  });

  const handlePlatformChange = (val: any) => {
    setAddPlacementForm({
      ...addPlacementForm,
      platformId: val.value,
    });
  };

  const handleNameFieldChange = (evt: any) => {
    setAddPlacementForm({
      ...addPlacementForm,
      [evt.target.name]: evt.target.value,
    });
  };

  const handleSlotTypeChange = (val: any) => {
    setAddPlacementForm({
      ...addPlacementForm,
      slotType: val.value,
    });
  };

  const handleFormSubmit = async () => {
    try {
      if (user) {
        const response = await placementService.createPlacement({
          placement: {
            name: addPlacementForm.name,
            platformId: addPlacementForm.platformId,
            slotType: addPlacementForm.slotType,
            adSlotIds: [],
          },
        });
        if (response) {
          showAlert('Placement Created Successfully', AlertVariant.SUCCESS);
        }
        handleClose();
      }
    } catch (error) {
      showAlert(`${(error as Error).message}`, AlertVariant.ERROR);
    }
  };

  useEffect(() => {
    if (addPlacementForm.name && addPlacementForm.platformId) {
      setFormFilled(false);
    } else {
      setFormFilled(true);
    }
  }, [addPlacementForm]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="h1-bold">Create New Placement</Typography>
        <CloseIcon onClick={handleClose} />
      </div>
      <div className={styles.body}>
        <div className={styles.formField}>
          <div className={styles.section}>
            <Typography variant="body-regular">Placement Name</Typography>
            <CarterInput
              type="text"
              name="name"
              autoComplete="off"
              onChange={handleNameFieldChange}
              value={addPlacementForm.name}
            />
          </div>
          <InventoryRadioGroup
            options={platformList}
            labelProps={{
              label: 'Platform',
              variant: 'body-medium',
            }}
            required
            disabled={!!platformId}
            selectedValue={addPlacementForm.platformId}
            handleChange={value => handlePlatformChange(value)}
          />
          <InventoryRadioGroup
            options={adSlotOptions}
            labelProps={{
              label: 'Slot Type',
              variant: 'body-medium',
            }}
            required
            disabled={!!slotType}
            selectedValue={addPlacementForm.slotType ?? ''}
            handleChange={value => handleSlotTypeChange(value)}
          />
        </div>
      </div>
      <div className={styles.footer}>
        <Button className={styles.buttons} label="Cancel" size="small" variant="text-only" onClick={handleClose} />
        <Button
          className={styles.buttons}
          label="Create Placement"
          variant="primary"
          disabled={formFilled}
          onClick={handleFormSubmit}
        />
      </div>
    </div>
  );
};

export default PlacementDrawer;
