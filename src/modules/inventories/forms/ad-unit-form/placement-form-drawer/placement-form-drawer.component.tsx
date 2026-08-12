import { useEffect, useMemo, useState, type ChangeEvent, type FC } from 'react';
import { SlotType } from 'types';
import { ChoiceCard, Drawer, TextField, Typography, showSnackbar } from 'carter-dsl';
import useSWR from 'swr';
import useUser from '@/contexts/user-data/user-data.hook';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import {
  getPlatformsWithAssets,
  getSlotTypesWithAssets,
} from '@/modules/inventories/inventory/helper/ad-unit-list.helper';
import {
  PlacementFormDrawerInput,
  withPlatformDescriptions,
  withSlotTypeDescriptions,
} from '../helper/ad-unit-form.helper';
import styles from './placement-form-drawer.module.scss';

interface IPlacementFormDrawerProps {
  open: boolean;
  handleClose: () => void;
  slotType?: SlotType;
  platformId?: string;
}

const PlacementFormDrawer: FC<IPlacementFormDrawerProps> = props => {
  const { open, handleClose, slotType, platformId } = props;
  const { adAssets, platformsImgAsset } = useConfigs();
  const { user } = useUser();
  const adSlotOptions = withSlotTypeDescriptions(getSlotTypesWithAssets({ adAssets }));
  const placementService = useMemo(() => new PlacementService(), []);
  const platformService = useMemo(() => new PlatformService(), []);
  const [formFilled, setFormFilled] = useState(true);
  const [addPlacementForm, setAddPlacementForm] = useState<PlacementFormDrawerInput>({
    name: '',
    platformId: platformId ?? '',
    slotType: slotType ?? '',
  });

  const { data: platformListResponse } = useSWR({ key: 'platform-list-placement-drawer' }, () =>
    platformService.getPlatforms(),
  );

  const platformTypesById = useMemo(() => {
    const map: Record<string, string> = {};
    platformListResponse?.content?.forEach(item => {
      if (item?.id && item?.type) map[item.id] = item.type;
    });
    return map;
  }, [platformListResponse?.content]);

  const platformList = withPlatformDescriptions(
    getPlatformsWithAssets({
      platformList: platformListResponse?.content ?? [],
      assets: platformsImgAsset,
    }),
    platformTypesById,
  );

  useEffect(() => {
    if (open) {
      setAddPlacementForm({
        name: '',
        platformId: platformId ?? '',
        slotType: slotType ?? '',
      });
    }
  }, [open, platformId, slotType]);

  const handleNameFieldChange = (evt: ChangeEvent<HTMLInputElement>) => {
    setAddPlacementForm({
      ...addPlacementForm,
      [evt.target.name]: evt.target.value,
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
          showSnackbar({ message: 'Placement Created Successfully', type: 'success' });
        }
        handleClose();
      }
    } catch (error) {
      showSnackbar({ message: (error as Error).message, type: 'error' });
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
    <Drawer
      open={open}
      drawerWidth="lg"
      onOpenChange={nextOpen => {
        if (!nextOpen) handleClose();
      }}
      header={{
        title: 'Create New Placement',
        onClose: handleClose,
      }}
      actions={[
        {
          children: 'Cancel',
          variant: 'secondary',
          size: 'small',
          onClick: handleClose,
        },
        {
          children: 'Create Placement',
          variant: 'primary',
          disabled: formFilled,
          onClick: handleFormSubmit,
        },
      ]}
    >
      <div className={styles.form_field}>
        <TextField
          id="name"
          name="name"
          type="text"
          autoComplete="off"
          label={{ label: 'Placement Name', required: true }}
          onChange={handleNameFieldChange}
          value={addPlacementForm.name}
        />
        <div className={styles.choice_section}>
          <div className={styles.choice_label}>
            <Typography variant="body-medium">Platform</Typography>
            <span className={styles.required} aria-hidden>
              *
            </span>
          </div>
          <div className={styles.choice_row} role="radiogroup" aria-label="Platform">
            {platformList.map(opt => (
              <ChoiceCard
                key={opt.value ?? opt.id}
                className={styles.choice_card}
                title={opt.label ?? ''}
                description={opt.description}
                imageSrc={opt.image}
                selected={addPlacementForm.platformId === opt.value}
                disabled={!!platformId && platformId !== opt.value}
                onClick={() =>
                  setAddPlacementForm(prev => ({
                    ...prev,
                    platformId: String(opt.value ?? ''),
                  }))
                }
              />
            ))}
          </div>
        </div>
        <div className={styles.choice_section}>
          <div className={styles.choice_label}>
            <Typography variant="body-medium">Slot Type</Typography>
            <span className={styles.required} aria-hidden>
              *
            </span>
          </div>
          <div className={styles.choice_row} role="radiogroup" aria-label="Slot Type">
            {adSlotOptions.map(opt => (
              <ChoiceCard
                key={opt.value}
                className={styles.choice_card}
                title={opt.label}
                description={opt.description}
                imageSrc={opt.image}
                selected={addPlacementForm.slotType === opt.value}
                disabled={!!slotType && slotType !== opt.value}
                onClick={() =>
                  setAddPlacementForm(prev => ({
                    ...prev,
                    slotType: String(opt.value),
                  }))
                }
              />
            ))}
          </div>
        </div>
      </div>
    </Drawer>
  );
};

export default PlacementFormDrawer;
