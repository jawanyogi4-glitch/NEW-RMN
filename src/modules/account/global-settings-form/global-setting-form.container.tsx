import { useMemo, useState } from 'react';
import { PageHeader, Button, Card, Select, Toggle, Typography, carterColors } from 'carter-dsl';
import { CURRENCY_OPTIONS } from '@/common/picker-options';
import { ChevronDownIcon, RotateCcw } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { joinClasses } from '@/common/helpers/join-classes.helper';
import { AD_ITEM_AUTO_APPROVAL_KEYS, CREATIVE_AUTO_APPROVAL_KEYS } from './helper/global-settings.helper';
import AutoApprovalSection from './components/auto-approval-section/auto-approval-section.component';
import { useGlobalSettingsForm } from './hooks/use-global-settings-form.hook';
import { useTimezoneOptions } from './hooks/use-timezone-options.hook';
import styles from './global-settings.module.scss';

const GlobalSettingForm: NextPageWithLayout = () => {
  const {
    account,
    isViewOnly,
    enableBidMultiplier,
    values,
    setFieldValue,
    handleSubmit,
    resetForm,
    dirty,
    isValid,
    budgetKeys,
    isAllAdItemSelected,
    isAllCreativeSelected,
    handleAutoApproveFieldChange,
    handleAllowAllClick,
    handleChangeRequestToggle,
  } = useGlobalSettingsForm();

  const {
    timezoneOptions,
    knownOptions,
    totalCount,
    isLoading: isLoadingTimezone,
    loadTimezoneDetails,
    handleTimezoneScroll,
  } = useTimezoneOptions({ initialTimezone: account?.timeZoneName });

  const [isApprovalSectionsOpen, setIsApprovalSectionsOpen] = useState(false);

  const currencyOptions = useMemo(() => CURRENCY_OPTIONS.map(item => ({ label: item.label, value: item.value })), []);

  const onChangeRequestToggle = (checked: boolean) => {
    handleChangeRequestToggle(checked);
    if (!checked) {
      setIsApprovalSectionsOpen(false);
    }
  };

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <PageHeader
        title="Global Settings"
        description="Manage network-wide defaults and permissions for your workspace."
        sticky
        actions={
          !isViewOnly && (
            <>
              <Button startIcon={<RotateCcw />} variant="secondary" disabled={!dirty} onClick={() => resetForm()}>
                Reset
              </Button>
              <Button variant="primary" type="submit" disabled={!dirty || !isValid}>
                Save changes
              </Button>
            </>
          )
        }
      />

      <Card className={styles.section_card}>
        <div className={styles.section_header}>
          <Typography variant="body-large" color={carterColors['text-primary']} className={styles.section_title}>
            Network Settings
          </Typography>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            Set the default timezone and currency used across your campaigns and reporting.
          </Typography>
        </div>
        <div className={styles.form_row}>
          <Select
            type="single"
            label={{ label: 'Timezone' }}
            placeholder="Select a timezone"
            disabled={isViewOnly}
            readOnly
            value={values.timeZoneName ?? ''}
            knownOptions={knownOptions}
            onValueChange={value => setFieldValue('timeZoneName', value)}
            list={
              {
                options: timezoneOptions,
                totalCount,
                loading: isLoadingTimezone,
                onOpen: loadTimezoneDetails,
                onLoadMore: handleTimezoneScroll,
              } as never
            }
          />
          <Select
            type="single"
            label={{ label: 'Currency' }}
            placeholder="Select a currency"
            disabled={isViewOnly}
            readOnly
            value={values?.currency ?? ''}
            onValueChange={value => setFieldValue('currency', value)}
            list={
              {
                options: currencyOptions,
                totalCount: currencyOptions.length,
              } as never
            }
          />
        </div>
      </Card>

      <Card className={styles.section_card}>
        <div className={styles.section_header}>
          <Typography variant="body-large" color={carterColors['text-primary']} className={styles.section_title}>
            Request Setting
          </Typography>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            Control which fields can be updated without re-approval. Enable Change Request and select the fields to
            allow direct changes.
          </Typography>
        </div>

        <div className={styles.toggle_list}>
          <Toggle
            id="wallet-toggle"
            size="small"
            label="Wallet"
            description="Allow wallet and budget adjustments without re-approval."
            checked={!!values.approveWalletRequest}
            disabled={isViewOnly}
            onCheckedChange={checked => setFieldValue('approveWalletRequest', checked)}
          />
          <div className={styles.change_request_row}>
            <Toggle
              id="change-request"
              size="small"
              label="Change Request"
              description="Let selected fields in Ad Items and Creatives update directly, skipping the approval workflow."
              checked={!!values.approveChangeRequest}
              disabled={isViewOnly}
              onCheckedChange={onChangeRequestToggle}
            />
            <button
              type="button"
              className={joinClasses(styles.expand_button, isApprovalSectionsOpen && styles.expand_button_open)}
              aria-expanded={isApprovalSectionsOpen}
              aria-label="Toggle Ad Items and Creatives"
              onClick={() => setIsApprovalSectionsOpen(prev => !prev)}
            >
              <ChevronDownIcon size={20} color={carterColors['text-secondary']} />
            </button>
          </div>

          <div
            className={joinClasses(
              styles.approval_sections,
              isApprovalSectionsOpen && styles.approval_sections_expanded,
            )}
            aria-hidden={!isApprovalSectionsOpen}
          >
            <div className={styles.approval_sections_inner}>
              <AutoApprovalSection
                title="Ad Items"
                type="adItem"
                isAllSelected={isAllAdItemSelected}
                disabled={isViewOnly}
                values={values.autoApproveFields.adItem}
                onAllowAllChange={() => handleAllowAllClick('adItem')}
                onFieldChange={(key, checked) => handleAutoApproveFieldChange(key, checked, 'adItem')}
                accordions={[
                  {
                    title: 'Configuration',
                    list: AD_ITEM_AUTO_APPROVAL_KEYS.CONFIGURATION,
                    defaultOpen: true,
                  },
                  {
                    title: 'Budget',
                    list: budgetKeys,
                  },
                  {
                    title: 'Audience Targeting',
                    list: AD_ITEM_AUTO_APPROVAL_KEYS.AUDIENCE,
                  },
                ]}
              />
              <AutoApprovalSection
                title="Creatives"
                type="creative"
                isAllSelected={isAllCreativeSelected}
                disabled={isViewOnly}
                values={values.autoApproveFields.creative}
                onAllowAllChange={() => handleAllowAllClick('creative')}
                onFieldChange={(key, checked) => handleAutoApproveFieldChange(key, checked, 'creative')}
                accordions={[
                  {
                    title: 'Creatives',
                    list: CREATIVE_AUTO_APPROVAL_KEYS,
                  },
                ]}
              />
            </div>
          </div>

          {enableBidMultiplier && (
            <Toggle
              id="bid-multiplier"
              size="small"
              label="Bid Multiplier"
              description="Allow bid multiplier changes to apply without re-approval."
              checked={values?.autoApproveFields?.sharedFields?.bidMultiplier ?? false}
              disabled={isViewOnly}
              onCheckedChange={checked => setFieldValue('autoApproveFields.sharedFields.bidMultiplier', checked)}
            />
          )}
        </div>
      </Card>
    </form>
  );
};

GlobalSettingForm.getLayout = page => <InternalLayout head={{ title: 'Global Settings' }}>{page}</InternalLayout>;

export default GlobalSettingForm;
