/* eslint-disable max-len */
import { useFormikContext } from 'formik';
import useSWR from 'swr';
import { useEffect, useMemo, useRef } from 'react';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { PanelsTopLeft } from '@/lib/icons';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import TargetingPlacementsForm from '@/modules/social-campaign-forms/ad-item/components/forms/unified-ad-item-placement-inventory-form/unified-ad-item-placement-form/unified-placement-form/unified-placement-form.component';
import { PlacementWithSelected } from '@/modules/social-campaign-forms/ad-item/helper/placement.types';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { getChannelPlacements } from '@/modules/social-campaign-forms/ad-item/components/forms/unified-ad-item-placement-inventory-form/unified-ad-item-placement-form/unified-placement-form/available-placements/available-placements.component';

interface IUnifiedAdItemPlacementForm {
  isEditMode?: boolean;
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}

const UnifiedAdItemPlacementForm: React.FC<IUnifiedAdItemPlacementForm> = ({ isEditMode, handleRemoveTargeting }) => {
  const { values, setValues, setFieldTouched } = useFormikContext<UnifiedAdItemFormInput>();
  const previousDevicesRef = useRef<string>();
  const initialPlacementsLoadedRef = useRef<boolean>(false);

  const adItemService = useMemo(() => new UnifiedAdItemService(), []);

  const { data: socialPlacements } = useSWR(
    values?.adAccounts?.length &&
      values?.adAccounts?.length > 0 &&
      values?.adTypes?.length &&
      values?.adTypes?.length > 0
      ? {
          key: 'unified-ad-slots',
          channels: values?.adAccounts.map(adAccount => adAccount.dspCode) || [],
          adTypes: values.adTypes,
          devices: values?.devices,
        }
      : null,

    params =>
      adItemService.getUnifiedAdSlotsAdvanced(
        {
          filter: {
            channels: params.channels,
            adTypes: params.adTypes,
            deviceTypes: Array.isArray(params.devices) ? params.devices : params.devices ? [params.devices] : [],
            dealType: values?.dealType,
          },
        },
        { silent: true },
      ),
  );

  useEffect(() => {
    if (isEditMode && values.inventory?.placements && values.inventory.placements.length > 0) {
      initialPlacementsLoadedRef.current = true;
    }

    if (socialPlacements?.channels && socialPlacements?.channels?.length > 0) {
      const validChannels = new Set(socialPlacements?.channels?.map(channel => channel.channelName));

      const updatedPlacements = {
        ...values.inventory,
        placements: (values.inventory?.placements ?? []).filter(
          (placement: { channelName: string | null | undefined }) => validChannels.has(placement.channelName),
        ),
      };

      setValues(prev => ({
        ...prev,
        inventory: {
          ...prev.inventory,
          placements: updatedPlacements.placements ?? [],
        },
      }));
    }
  }, [isEditMode, socialPlacements, setValues]);

  useEffect(() => {
    if (previousDevicesRef.current !== values.devices && !isEditMode && !initialPlacementsLoadedRef.current) {
      if (values.devices && socialPlacements) {
        const allChannelPlacements: PlacementWithSelected[] = [];
        socialPlacements.channels?.map(data => {
          if (data?.channelName) {
            const channelPlacements = getChannelPlacements(data as any);
            allChannelPlacements.push(...channelPlacements);
          }
          return allChannelPlacements;
        });

        setValues(prev => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: allChannelPlacements,
          },
        }));
        initialPlacementsLoadedRef.current = true;
      } else if (
        !values.devices ||
        values.devices === '' ||
        (Array.isArray(values.devices) && values.devices.length === 0)
      ) {
        setValues(prev => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: [],
          },
        }));
        initialPlacementsLoadedRef.current = false;
      }
    }

    previousDevicesRef.current = values.devices;
  }, [values.devices, socialPlacements, setValues, isEditMode]);

  const handleUpdateSelectedPlacement = (placement: PlacementWithSelected, operation: 'add' | 'remove') => {
    setFieldTouched('inventory.placements', true);

    setValues(prev => {
      if (operation === 'add') {
        if (prev.inventory?.placements?.some((p: PlacementWithSelected) => p.placementId === placement.placementId)) {
          return prev;
        }
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: [...(prev.inventory?.placements || []), placement],
          },
        };
      } else {
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements:
              prev.inventory?.placements?.filter(
                (p: PlacementWithSelected) => p.placementId !== placement.placementId,
              ) || [],
          },
        };
      }
    });
  };

  const handleUpdateBatchPlacements = (placements: PlacementWithSelected[], operation: 'add' | 'remove') => {
    setFieldTouched('inventory.placements', true);

    setValues(prev => {
      if (operation === 'add') {
        const existingPlacements = prev.inventory?.placements || [];
        const newPlacements = placements.filter(
          placement => !existingPlacements.some((p: PlacementWithSelected) => p.placementId === placement.placementId),
        );
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: [...existingPlacements, ...newPlacements],
          },
        };
      } else {
        const placementIds = placements.map(p => p.placementId);
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements:
              prev.inventory?.placements?.filter((p: PlacementWithSelected) => !placementIds.includes(p.placementId)) ||
              [],
          },
        };
      }
    });
  };

  return (
    <FormCardLayout
      headerProps={{
        icon: <PanelsTopLeft />,
        title: 'Select Placement',
        subTitle: 'Choose the exact ad surfaces within your active channels',
      }}
      collapseProps={{
        showAddRemoveActions: true,
        onDismiss: () => handleRemoveTargeting('placements'),
      }}
    >
      <TargetingPlacementsForm
        isEditable={isEditMode}
        channels={(socialPlacements?.channels || []) as any}
        selectedPlacements={values?.inventory?.placements || []}
        updateSelectedPlacement={handleUpdateSelectedPlacement}
        updateBatchPlacements={handleUpdateBatchPlacements}
        emptySelectionText="No placements selected. Choose from available placements."
      />
    </FormCardLayout>
  );
};

export default UnifiedAdItemPlacementForm;
