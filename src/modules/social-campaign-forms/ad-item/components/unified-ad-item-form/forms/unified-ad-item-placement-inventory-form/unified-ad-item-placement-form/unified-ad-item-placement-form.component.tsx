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
import TargetingPlacementsForm from '@/modules/social-campaign-forms/ad-item/components/unified-ad-item-form/forms/unified-ad-item-placement-inventory-form/unified-ad-item-placement-form/unified-placement-form/unified-placement-form.component';
import { PlacementWithSelected } from '@/modules/social-campaign-forms/ad-item/helper/placement.types';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { getChannelPlacements } from '@/modules/social-campaign-forms/ad-item/components/unified-ad-item-form/forms/unified-ad-item-placement-inventory-form/unified-ad-item-placement-form/unified-placement-form/available-placements/available-placements.component';
import {
  applyPlacementSelectionBatch,
  upsertPlacementSelection,
  removePlacementExchanges,
  removePlacementSelection,
} from '@/modules/social-campaign-forms/ad-item/helper/unified-ad-slot-tree.helper';
import { useCampaignDetails } from '@/modules/social-campaign-forms/contexts/campaign-details.provider';

interface IUnifiedAdItemPlacementForm {
  isEditMode?: boolean;
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}

const normalizeAdType = (adType: string) => adType.toUpperCase();

const UnifiedAdItemPlacementForm: React.FC<IUnifiedAdItemPlacementForm> = ({ isEditMode, handleRemoveTargeting }) => {
  const { values, setValues, setFieldTouched } = useFormikContext<UnifiedAdItemFormInput>();
  const { campaign } = useCampaignDetails();
  const previousDevicesRef = useRef<string>();
  const previousAdTypesRef = useRef<string[]>();
  const initialPlacementsLoadedRef = useRef<boolean>(false);

  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const campaignObjective = campaign?.objective;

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
          campaignObjective,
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
            ...(params.campaignObjective ? { campaignObjectives: [params.campaignObjective] } : {}),
          },
        },
        { silent: true },
      ),
  );

  useEffect(() => {
    const currentAdTypes = (values.adTypes ?? []).map(normalizeAdType);
    const previousAdTypes = previousAdTypesRef.current;

    if (previousAdTypes !== undefined) {
      const currentAdTypeSet = new Set(currentAdTypes);
      const removedAdTypes = previousAdTypes.filter(adType => !currentAdTypeSet.has(adType));

      if (removedAdTypes.length > 0) {
        setValues(prev => {
          const currentPlacements = (prev.inventory?.placements ?? []) as PlacementWithSelected[];
          const filteredPlacements = currentPlacements.filter(placement => {
            const placementAdType = placement.adTypeName ? normalizeAdType(placement.adTypeName) : undefined;
            return !placementAdType || !removedAdTypes.includes(placementAdType);
          });

          if (filteredPlacements.length === currentPlacements.length) {
            return prev;
          }

          return {
            ...prev,
            inventory: {
              ...prev.inventory,
              placements: filteredPlacements,
            },
          };
        });
      }
    }

    previousAdTypesRef.current = currentAdTypes;
  }, [values.adTypes, setValues]);

  useEffect(() => {
    if (isEditMode && values.inventory?.placements && values.inventory.placements.length > 0) {
      initialPlacementsLoadedRef.current = true;
    }

    if (socialPlacements?.channels && socialPlacements?.channels?.length > 0) {
      const validPlacementIds = new Set(
        socialPlacements.channels.flatMap(channel =>
          getChannelPlacements(channel as any).map(placement => placement.placementId),
        ),
      );

      setValues(prev => {
        const currentPlacements = (prev.inventory?.placements ?? []) as PlacementWithSelected[];
        const filteredPlacements = currentPlacements.filter(placement => validPlacementIds.has(placement.placementId));

        if (filteredPlacements.length === currentPlacements.length) {
          return prev;
        }

        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: filteredPlacements,
          },
        };
      });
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
      const currentPlacements = prev.inventory?.placements || [];

      if (operation === 'add') {
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: upsertPlacementSelection(currentPlacements as PlacementWithSelected[], placement),
          },
        };
      }

      if (placement.adExchange?.length === 1) {
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: removePlacementExchanges(
              currentPlacements as PlacementWithSelected[],
              placement.placementId,
              placement.adExchange,
            ),
          },
        };
      }

      return {
        ...prev,
        inventory: {
          ...prev.inventory,
          placements: removePlacementSelection(currentPlacements as PlacementWithSelected[], placement.placementId),
        },
      };
    });
  };

  const handleUpdateBatchPlacements = (placements: PlacementWithSelected[], operation: 'add' | 'remove') => {
    setFieldTouched('inventory.placements', true);

    setValues(prev => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        placements: applyPlacementSelectionBatch(
          (prev.inventory?.placements || []) as PlacementWithSelected[],
          placements,
          operation,
        ),
      },
    }));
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
