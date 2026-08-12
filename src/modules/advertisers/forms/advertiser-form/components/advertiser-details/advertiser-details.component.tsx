import { KeyboardEvent, useMemo, useState } from 'react';
import { Button, Chip, RadioGroup, SectionCard, Select, TextField, Typography } from 'carter-dsl';
import { useFormikContext } from 'formik';
import uniq from 'lodash/uniq';
import { BOOLEAN_ENUM } from '@/common/constants';
import { ADVERTISER_TYPES, BOOLEAN_OPTIONS } from '@/common/picker-options';
import { useParentCompanyForDropdown } from '@/contexts/parent-companies/parent-company.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { FileTextIcon, PlusIcon, SearchIcon } from '@/lib/icons';
import { getTouchedFieldError } from '@/common/form-helper';
import { AdvertiserFormType } from '../../helper/advertiser-form.helper';
import AddNewParentDrawer from '../add-parent-drawer/add-parent-drawer.component';
import styles from './advertiser-details.module.scss';

const AdvertiserDetails = () => {
  const { platformScope } = useAccountFeatures();
  const { values, errors, touched, setValues, setFieldValue, setFieldTouched, handleChange } =
    useFormikContext<AdvertiserFormType>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [domainInput, setDomainInput] = useState('');

  const {
    parentCoList: parentCompanyList,
    isLoading: isLoadingParentCompany,
    totalCount,
    refetchParentCompanyList,
    handleSearch,
    handleScroll,
  } = useParentCompanyForDropdown();

  const nameError = getTouchedFieldError(touched, errors, 'name');
  const customIdError = getTouchedFieldError(touched, errors, 'customId');
  const typeError = getTouchedFieldError(touched, errors, 'type');
  const shareError = getTouchedFieldError(touched, errors, 'publisherSharePerc');

  const parentOptions = useMemo(
    () =>
      ((parentCompanyList as { label: string; value: string }[]) ?? []).map(option => ({
        label: option.label,
        value: String(option.value),
      })),
    [parentCompanyList],
  );

  const knownParentOptions = useMemo(() => {
    if (!values.parentCompanyId) return [];
    return [{ label: values.parentCompanyName || values.parentCompanyId, value: values.parentCompanyId }];
  }, [values.parentCompanyId, values.parentCompanyName]);

  const addDomains = (raw: string) => {
    const keyword = raw.includes(',')
      ? raw
          .split(',')
          .map(word => word.trim())
          .filter(Boolean)
      : raw.trim().length
      ? [raw.trim()]
      : [];
    if (!keyword.length) return;
    const originalList = values.domains ?? [];
    const uniqKeywords = uniq(keyword).filter(item => !originalList.includes(item));
    if (!uniqKeywords.length) return;
    setFieldValue('domains', originalList.concat(uniqKeywords));
    setDomainInput('');
  };

  const handleDomainKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!['Enter', 'NumpadEnter'].includes(event.key) || !domainInput.trim()) return;
    event.preventDefault();
    addDomains(domainInput);
  };

  return (
    <>
      <SectionCard icon={<FileTextIcon size={24} />} label="Advertiser Details">
        <div className={styles.section_fields}>
          <TextField
            data-testid="advertiser-name-input"
            id="name"
            name="name"
            value={values.name}
            onChange={handleChange}
            placeholder="Enter your name"
            label={{ label: 'Name', required: true }}
            validationState={nameError ? 'error' : 'none'}
            helperText={nameError}
          />

          {platformScope.offsite ? (
            <div className={styles.domains_field}>
              <TextField
                id="domains"
                name="domains-input"
                value={domainInput}
                onChange={event => setDomainInput(event.target.value)}
                onKeyDown={handleDomainKeyDown}
                placeholder="Input domains to associate with the advertiser"
                label={{ label: 'Domains' }}
                helperText={!values.domains?.length ? 'Press Enter to add domains' : undefined}
              />
              {Number(values.domains?.length) > 0 && (
                <div className={styles.domains_chips}>
                  {values.domains?.map(domain => (
                    <Chip
                      key={domain}
                      label={
                        <Typography length={30} variant="label-default">
                          {domain}
                        </Typography>
                      }
                      size="small"
                      onRemove={() => {
                        const next = (values.domains ?? []).filter(item => item !== domain);
                        setFieldValue('domains', next);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div />
          )}

          <TextField
            data-testid="advertiser-custom-id-input"
            id="customId"
            name="customId"
            maxLength={30}
            value={values.customId || ''}
            onChange={handleChange}
            placeholder="Enter custom advertiser Id"
            label={{ label: 'Custom Advertiser Id' }}
            validationState={customIdError ? 'error' : 'none'}
            helperText={customIdError}
          />

          <Select
            type="multi"
            label={{ label: 'Category', required: true }}
            placeholder="Select the brand's category"
            leadingIcon={<SearchIcon size={16} />}
            value={values.type.map(item => String(item.value))}
            knownOptions={values.type.map(item => ({ label: item.label, value: String(item.value) }))}
            onValueChange={selected => {
              const next = ADVERTISER_TYPES.filter(option => selected.includes(option.value));
              setFieldValue('type', next);
            }}
            validationState={typeError ? 'error' : 'none'}
            helperText={typeError}
            data-testid="advertiser-brand-category-input"
            list={
              {
                options: ADVERTISER_TYPES.map(option => ({
                  label: option.label,
                  value: String(option.value),
                })),
                totalCount: ADVERTISER_TYPES.length,
              } as never
            }
          />

          <RadioGroup
            name="isRevenueSharingEnabled"
            label={{ label: 'Revenue Sharing', required: true }}
            orientation="horizontal"
            variant="container"
            value={values.isRevenueSharingEnabled ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
            options={BOOLEAN_OPTIONS}
            onValueChange={value => {
              setValues(prev => ({
                ...prev,
                isRevenueSharingEnabled: value === BOOLEAN_ENUM.YES,
                publisherSharePerc: undefined,
              }));
            }}
          />

          <div className={styles.parent_field}>
            <Button
              type="button"
              variant="tertiary"
              size="small"
              className={styles.add_parent_btn}
              startIcon={<PlusIcon />}
              onClick={() => setDrawerOpen(true)}
              data-testid="advertiser-add-new-button"
            >
              Add new
            </Button>
            <Select
              type="single"
              label={{ label: 'Parent Company' }}
              placeholder="Select parent company"
              leadingIcon={<SearchIcon size={16} />}
              value={values.parentCompanyId}
              knownOptions={knownParentOptions}
              onValueChange={value => {
                const selected = parentOptions.find(option => option.value === value);
                setValues(prev => ({
                  ...prev,
                  parentCompanyId: value,
                  parentCompanyName: selected?.label ?? '',
                }));
              }}
              data-testid="advertiser-parent-company-input"
              list={
                {
                  options: parentOptions,
                  totalCount: Number(totalCount) || parentOptions.length,
                  loading: isLoadingParentCompany,
                  onSearch: handleSearch,
                  onLoadMore: Number(totalCount) > parentOptions.length ? handleScroll : undefined,
                } as never
              }
            />
          </div>

          <TextField
            data-testid="advertiser-revenue-percentage-input"
            id="publisherSharePerc"
            name="publisherSharePerc"
            disabled={!values.isRevenueSharingEnabled}
            placeholder="Fill in the sharing %"
            label={{ label: 'Revenue Sharing %', required: true }}
            value={
              values.publisherSharePerc !== null && values.publisherSharePerc !== undefined
                ? String(values.publisherSharePerc)
                : ''
            }
            validationState={shareError ? 'error' : 'none'}
            helperText={shareError}
            onChange={e => {
              let value = e.target.value;
              if (value === '') {
                setFieldValue('publisherSharePerc', undefined);
                return;
              }
              const decimalIndex = value.indexOf('.');
              if (decimalIndex !== -1) {
                const decimals = value.substring(decimalIndex + 1);
                if (decimals.length > 3) {
                  value = value.substring(0, decimalIndex + 4);
                }
              }
              setFieldValue('publisherSharePerc', value);
            }}
            onBlur={() => setFieldTouched('publisherSharePerc', true)}
          />
        </div>
      </SectionCard>

      <AddNewParentDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onCreate={() => {
          setDrawerOpen(false);
          refetchParentCompanyList();
        }}
      />
    </>
  );
};

export default AdvertiserDetails;
