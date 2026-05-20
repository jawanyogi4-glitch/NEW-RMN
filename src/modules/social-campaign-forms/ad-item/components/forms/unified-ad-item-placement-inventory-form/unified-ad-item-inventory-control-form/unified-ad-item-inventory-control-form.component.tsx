import { CarterChipInput, carterColors, CarterMultiSelect, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useMemo, useState } from 'react';
import uniq from 'lodash/uniq';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { UsersIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import { useSourceDomainForAdvertisers } from '@/modules/social-campaign-forms/ad-item/helper/placement-helper';
import { useCampaignDetails } from '@/modules/social-campaign-forms/contexts/campaign-details.provider';
import styles from './unified-ad-item-inventory-control-form.module.scss';

interface IUnifiedAdItemInventoryControlForm {
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}

const UnifiedAdItemInventoryControlForm: React.FC<IUnifiedAdItemInventoryControlForm> = ({ handleRemoveTargeting }) => {
  const { values, setFieldValue, setValues } = useFormikContext<UnifiedAdItemFormInput>();
  const { isViewMode } = useAdItemFormStatus();
  const { campaign } = useCampaignDetails();
  const [multiSelectKey, setMultiSelectKey] = useState<number>(1);

  const hasInventoryDetailsData = useMemo(() => {
    const inv = values.inventory ?? {};
    const apps = Array.isArray(inv.sourceApps) ? inv.sourceApps.length : 0;
    const domains = Array.isArray(inv.sourceDomains) ? inv.sourceDomains.length : 0;
    const blockedApps = values.blockedApps?.length ?? 0;
    const blockedCategories = values.blockedCategories?.length ?? 0;
    const blockedDomains = values.blockedDomains?.length ?? 0;
    return apps + domains + blockedApps + blockedCategories + blockedDomains > 0;
  }, [
    values.inventory?.sourceApps,
    values.inventory?.sourceDomains,
    values.blockedApps,
    values.blockedCategories,
    values.blockedDomains,
  ]);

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

  return (
    <FormCardLayout
      headerProps={{
        icon: <UsersIcon color={carterColors['yellow-500']} />,
        iconVariant: 'warning',
        title: 'Inventory Controls',
        subTitle: 'Block or allowlist specific apps, publishers, and categories',
      }}
      collapseProps={{
        isActive: hasInventoryDetailsData,
        showAddRemoveActions: true,
        onDismiss: () => handleRemoveTargeting('inventory'),
      }}
    >
      <div className={styles.container}>
        <div className={styles.section_container}>
          <Typography variant="body-regular" color={carterColors['text-800']}>
            Apps
          </Typography>
          <div className={styles.content_container}>
            <div className={styles.row_container}>
              <Field
                label={<Typography color={carterColors['green-500']}>Allowed Apps</Typography>}
                className={styles.field_item}
                footerNote="Only serve ads in these apps"
              >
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
              <Field
                label={<Typography color={carterColors['red-500']}>Blocked Apps</Typography>}
                className={styles.field_item}
                footerNote="Never serve ads in these apps"
              >
                <CarterChipInput
                  id="blocked-apps"
                  placeholder="Write blocked app name"
                  chips={values.blockedApps}
                  disabled={isViewMode}
                  onChipsChange={handleChipsChange('blockedApps')}
                  addButtonText="Add"
                  allowDuplicateChips={false}
                />
              </Field>
            </div>
            <FooterWithNote note="Leave both empty to run across all apps. Allowed list takes precedence over blocked list if both are set." />
          </div>
        </div>

        <div className={styles.section_container}>
          <Typography variant="body-regular" color={carterColors['text-800']}>
            Publisher Domains
          </Typography>
          <div className={styles.content_container}>
            <div className={styles.row_container}>
              <Field
                label={<Typography color={carterColors['green-500']}>Allowed Domains</Typography>}
                className={styles.field_item}
                footerNote="Only serve ads in these domains"
              >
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
              <Field
                label={<Typography color={carterColors['red-500']}>Blocked Domains</Typography>}
                className={styles.field_item}
                footerNote="Never serve ads in these domains"
              >
                <CarterChipInput
                  id="blocked-domains"
                  placeholder="Write blocked domain name"
                  chips={values.blockedDomains}
                  disabled={isViewMode}
                  onChipsChange={handleChipsChange('blockedDomains')}
                  addButtonText="Add"
                  allowDuplicateChips={false}
                />
              </Field>
            </div>
            <FooterWithNote note="Leave both empty to run across all domains. Allowed list takes precedence over blocked list if both are set." />
          </div>
        </div>

        <div className={styles.section_container} data-halfWidth>
          <Field
            label={<Typography color={carterColors['red-500']}>Blocked Categories</Typography>}
            footerNote="Block entire IAB content categories from receiving your ads"
          >
            <CarterChipInput
              id="blocked-apps"
              placeholder="Add blocked categories"
              chips={values.blockedCategories}
              disabled={isViewMode}
              onChipsChange={handleChipsChange('blockedCategories')}
              addButtonText="Add"
              allowDuplicateChips={false}
            />
          </Field>
        </div>
      </div>
    </FormCardLayout>
  );
};

const FooterWithNote = ({ note }: { note: string }) => {
  return (
    <div className={styles.footer_note}>
      <Typography variant="body-regular" color={carterColors['text-500']}>
        {note}
      </Typography>
    </div>
  );
};

export default UnifiedAdItemInventoryControlForm;
