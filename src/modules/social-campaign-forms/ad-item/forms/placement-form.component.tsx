import { BookUser, ChevronRight, CopyPlus, Landmark } from 'lucide-react';
import { useFormikContext } from 'formik';
import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { Button, CarterChipInput, carterColors, CarterMultiSelect, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import uniq from 'lodash/uniq';
import Field from '@/components/field/field.component';
// import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { showDialog } from '@/redux/actions';
import useUser from '@/contexts/user-data/user-data.hook';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { CloseIcon } from '@/lib/icons';
import InfoSupportTip from '../../common/info-support-tip/info-support-tip.component';
import styles from '../styles/social-placement-form.module.scss';
import { UnifiedAdItemFormInput, UnifiedAudienceTargetingOptionType } from '../helper/social-ad-item-form-types';
import { chipInputFields } from '../helper/social-ad-item-form.helper';
import { useAdItemFormStatus } from '../context/ad-item-status.provider';
import { IFormSectionProps } from '../components/ad-item-form.component';
import { PlacementWithSelected } from '../helper/placement.types';
import TargetingPlacementsForm from '../../common/unified-placement-form/unified-placement-form.component';
import { getDialogPropsForTargeting } from '../helper/remove-targeting.helper';
import { getChannelPlacements } from '../../common/available-placements/avaialble-placements.component';
import { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { useSourceDomainForAdvertisers } from '../helper/placement-helper';

const PlacementForm: React.FC<IFormSectionProps> = ({ isEditMode, onValidate, validationErrors }) => {
  const { isViewMode } = useAdItemFormStatus();
  const {
    values,
    errors: _errors,
    touched,
    setValues,
    submitForm,
    setFieldValue,
    setFieldTouched,
  } = useFormikContext<UnifiedAdItemFormInput>();
  // const configService = useMemo(() => new UnifiedCampaignService(), []);
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const [multiSelectKey, setMultiSelectKey] = useState<number>(1);
  const previousDevicesRef = useRef<string>();
  const initialPlacementsLoadedRef = useRef<boolean>(false);

  const { campaign } = useCampaignDetails();

  // const { data } = useSWR(
  //   {
  //     key: 'placement-config-details',
  //   },
  //   () =>
  //     configService.findOffsiteCampaignConfig({
  //       channels: Array.from(new Set(values.adAccounts?.map(adAccount => adAccount?.dspCode).filter(Boolean) ?? [])),
  //       requestedFields: ['inventory_type', 'devices'],
  //     }),
  // );

  const { isAdvertiser } = useUser();

  const handleSaveAndProceed = async () => {
    // Mark placement field as touched when user tries to submit

    if (onValidate) {
      const isValid = await onValidate();
      if (isValid) {
        submitForm();
      }
    }
  };

  const handleChipsChange =
    (valueKey: string, isInventory: boolean = false) =>
    (newChips: string[]) => {
      if (isInventory) {
        setValues(prev => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            [valueKey]: newChips,
          },
        }));
      } else {
        setValues(prev => ({
          ...prev,
          [valueKey]: newChips,
        }));
      }
    };

  const { list: domainList, setLocalDomains } = useSourceDomainForAdvertisers({ brandId: campaign?.brandId ?? '' });

  const handleSoloInsert = (e: any) => {
    let keyword: string[] = [];
    if (['Enter', 'NumpadEnter'].includes(e.key) && e.target.value) {
      e.preventDefault();
      if (e.target.value.includes(',')) {
        keyword = e.target.value
          .split(',')
          .map((word: string) => word.trim())
          .filter(Boolean);
      } else {
        keyword = e.target.value.trim().length ? [e.target.value.trim()] : [];
      }
      if (keyword.length > 0) {
        const originalList = values.inventory?.sourceDomains ?? [];
        const uniqKeywords = uniq(keyword).filter(item => !originalList.includes(item));
        if (uniqKeywords.length) {
          setFieldValue('inventory.sourceDomains', originalList.concat(uniqKeywords));
          setLocalDomains(prev => uniq(prev.concat(uniqKeywords)));
        }
      }
    }
  };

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
      adItemService.getUnifiedAdSlotsAdvanced({
        filter: {
          channels: params.channels,
          adTypes: params.adTypes,
          deviceTypes: Array.isArray(params.devices) ? params.devices : params.devices ? [params.devices] : [],
          dealType: values?.dealType,

          ...(values?.inventory?.placements?.length > 0
            ? {
                placementIds: values.inventory.placements.map((p: { placementId: string | number }) => p.placementId),
              }
            : {}),
        },
      }),
  );

  useEffect(() => {
    // In edit mode, mark placements as loaded if they exist to prevent overriding
    if (isEditMode && values.inventory?.placements && values.inventory.placements.length > 0) {
      initialPlacementsLoadedRef.current = true;
    }

    // remove associated placements if channels got removed
    if (socialPlacements?.channels && socialPlacements?.channels?.length > 0) {
      const validChannels = new Set(socialPlacements?.channels?.map(channel => channel.channelName));

      const updatedPlacements = {
        ...values.inventory,
        placements: values.inventory.placements.filter((placement: { channelName: string | null | undefined }) =>
          validChannels.has(placement.channelName),
        ),
      };

      setValues(prev => {
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            placements: updatedPlacements.placements ?? [],
          },
        };
      });
    }
  }, [isEditMode, socialPlacements, setValues]);

  useEffect(() => {
    // Only trigger if devices value has actually changed and not in edit mode
    // In edit mode, preserve the existing selected placements from API
    if (previousDevicesRef.current !== values.devices && !isEditMode && !initialPlacementsLoadedRef.current) {
      if (values.devices && socialPlacements) {
        // Devices selected - populate with available placements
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
        // Devices removed/empty - clear placements (validation is already triggered in targeting form)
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

  const handleRemoveTargeting = (type: UnifiedAudienceTargetingOptionType) => {
    const dialogBaseProps = getDialogPropsForTargeting(type, setValues, setFieldValue, isAdvertiser, setFieldTouched);
    showDialog({
      ...dialogBaseProps,
      variant: 'danger',
      confirmButtonProps: {
        label: 'Yes, Delete',
        ...dialogBaseProps.confirmButtonProps,
      },
    });
  };

  const router = useRouter();

  const shouldShowPlacementError =
    // @ts-ignore
    touched?.inventory?.placements && (!values.inventory?.placements || values.inventory?.placements?.length === 0);

  return (
    <div className={styles.container}>
      {shouldShowPlacementError && (
        <Typography variant="body-regular" color={carterColors['red-700']}>
          Placements are required
        </Typography>
      )}
      <div className={styles.placement_container}>
        <FormHeaderSnippet
          icon={<CopyPlus />}
          title="Select Placement"
          subTitle="Select Placements and the DSP you want your campaign to target*"
          ActionComponent={
            !isViewMode ? (
              <Button
                onClick={() => handleRemoveTargeting('placements')}
                icon={<CloseIcon className={styles.close_icon} />}
                size="small"
                variant="danger"
              />
            ) : undefined
          }
        />
        <div className={styles.placement_body_container}>
          <InfoSupportTip
            infoBackgroundColor={carterColors['grey-200']}
            tip={
              'Choose where your ads will appear across platforms and environments. ' +
              'Each placement represents a specific ad surface within a channel ' +
              '(for example, Facebook Feed, Instagram Stories, or Marketplace etc). ' +
              'You can select multiple placements to expand your campaign reach.'
            }
          />
          <TargetingPlacementsForm
            isEditable={true}
            channels={(socialPlacements?.channels || []) as any}
            selectedPlacements={values?.inventory?.placements || []}
            updateSelectedPlacement={handleUpdateSelectedPlacement}
            updateBatchPlacements={handleUpdateBatchPlacements}
            emptySelectionText="No placements selected. Choose from available placements."
          />
        </div>
      </div>

      <div className={styles.inventory_container}>
        <FormHeaderSnippet
          icon={<BookUser />}
          title="Channel Specific Details"
          subTitle="Please set channel specific details for the selected placements"
        />
      </div>

      <div className={styles.inventory_container}>
        <FormHeaderSnippet
          icon={<Landmark />}
          title="Inventory Details"
          subTitle="Set Inventory details for Ad Item*"
          ActionComponent={
            !isViewMode ? (
              <Button
                onClick={() => handleRemoveTargeting('inventory')}
                icon={<CloseIcon className={styles.close_icon} />}
                size="small"
                variant="danger"
              />
            ) : undefined
          }
        />

        <div className={styles.inventory_container}>
          <div className={styles.inventory_body_container}>
            <InfoSupportTip
              infoBackgroundColor={carterColors['grey-200']}
              tip="Set Details for Ad Item. This helps organize and track campaigns effectively"
            />
            <div className={styles.inventory_fields_wrapper}>
              {/* <Field
                label="Inventory Type"
                required
                errorMessage={(errors.inventory as any)?.sellerTypes}
                className={styles.field_item}
              >
                <CarterRadioGroup
                  options={getUnifiedFieldsAndValues(data, 'inventory_type')}
                  radioFirst
                  value={values?.inventory?.sellerTypes}
                  disabled
                  className={styles.radio_wrapper}
                  onValueChange={newValue => {
                    setFieldTouched('inventory.sellerTypes', true);
                    setValues(prev => ({
                      ...prev,
                      inventory: {
                        ...prev.inventory,
                        sellerTypes: newValue,
                      },
                    }));
                  }}
                />
              </Field> */}
              {chipInputFields.map(({ id, label, placeholder, valueKey }) => (
                <Field key={id} label={label} className={styles.field_item}>
                  <CarterChipInput
                    id={id}
                    placeholder={placeholder}
                    chips={values[valueKey as keyof UnifiedAdItemFormInput]}
                    disabled={isViewMode}
                    onChipsChange={handleChipsChange(valueKey)}
                    addButtonText="Add"
                    allowDuplicateChips={false}
                  />
                </Field>
              ))}
              <Field label="Targeted Apps">
                <CarterChipInput
                  id="source-apps"
                  placeholder="Write targeted app name"
                  chips={values.inventory?.sourceApps}
                  disabled={isViewMode}
                  onChipsChange={handleChipsChange('sourceApps', true)}
                  addButtonText="Add"
                  allowDuplicateChips={false}
                />
              </Field>
              <Field label="Targeted Publisher Domains ">
                <CarterMultiSelect
                  freeSolo
                  key={`advertiser-domains-${multiSelectKey}`}
                  placeholder="Enter publisher domain name"
                  options={domainList ?? []}
                  disabled={isViewMode}
                  value={values.inventory?.sourceDomains ?? []}
                  isOptionEqualToValue={(opt, val) => opt === val}
                  onChange={(e, selected, reason) => {
                    if (reason === 'createOption') {
                      handleSoloInsert(e);
                      setMultiSelectKey(prev => prev + 1);
                    } else {
                      setFieldValue('inventory.sourceDomains', selected);
                    }
                  }}
                  renderItem={item => <Typography trimLength={30}>{item}</Typography>}
                  maxLength={2048}
                  chipProps={{
                    containerProps: {
                      className: styles.chips_wrapper,
                    },
                  }}
                />
              </Field>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.navigate_to_next}>
        <Button
          icon={
            <ChevronRight
              color={
                validationErrors && validationErrors?.length > 0 ? carterColors['grey-600'] : carterColors['brand-600']
              }
            />
          }
          variant="tertiary"
          label={router?.query?.step ? 'Save & Proceed' : 'Save & Exit'}
          disabled={validationErrors && validationErrors?.length > 0}
          onClick={handleSaveAndProceed}
        />
      </div>
    </div>
  );
};

export default PlacementForm;
