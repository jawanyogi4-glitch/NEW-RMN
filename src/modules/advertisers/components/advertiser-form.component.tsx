import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { useFormik } from 'formik';
import {
  CarterInput,
  CarterRadioGroup,
  Button as CarterButton,
  TabularAutocomplete,
  CarterSelect,
  Typography,
  CarterMultiSelect,
} from 'shyftlabs-dsl';
import { Advertiser, AdvertiserInput, StatusType } from 'types';
import uniq from 'lodash/uniq';
import { Drawer } from '@/lib/material-ui';
import PageHeader from '@/components/page-header/page-header.component';
import { ADVERTISER_TYPES, BOOLEAN_OPTIONS } from '@/common/picker-options';
import Field from '@/components/field/field.component';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { BOOLEAN_ENUM } from '@/common/constants';
import { addAdvertiserSchema } from '@/common/schemas/advertiser-schema.yup';
import { useParentCompanyForDropdown } from '@/contexts/parent-companies/parent-company.hook';
import { PlusIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { showAlert } from '@/redux/actions';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from '../styles/advertiser-form.module.scss';
import { getAdvertiserCategoryColumns } from '../helpers/advertiser-column.helper';
import AddNewParentDrawer from './drawer/add-parent-drawer.component';

type AdvertiserFormType = Omit<AdvertiserInput, 'accountId' | 'type' | 'parentCompanyId'> & {
  type: typeof ADVERTISER_TYPES;
  publisherSharePerc?: string | number;
  parentCompanyId: string;
  parentCompanyName?: string;
  isRevenueSharingEnabled: boolean;
};

const AdvertiserForm = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [categoryList, setCategoryList] = useState(ADVERTISER_TYPES ?? []);
  const router = useRouter();
  const { platformScope } = useAccountFeatures();
  const advertiserId = router.query.id as string;
  const isEditForm = !!advertiserId;
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [multiSelectKey, setMultiSelectKey] = useState<number>(1);
  const [formInitialValues, setFormInitialValues] = useState<AdvertiserFormType>({
    name: '',
    customId: '',
    parentCompanyId: '',
    parentCompanyName: '',
    domains: [],
    isRevenueSharingEnabled: false,
    publisherSharePerc: undefined,
    type: [],
    status: StatusType.Active,
  });

  const [localDomains, setLocalDomains] = useState<Array<string>>([]);

  const {
    parentCoList: parentCompanyList,
    isLoading: isLoadingParentCompany,
    totalCount,
    handleSearch,
    handleScroll,
  } = useParentCompanyForDropdown();

  useSWR(
    { key: 'advertisers', advertiserId },
    payload => (payload.advertiserId ? advertiserService.getAdvertiserById(payload.advertiserId) : undefined),
    {
      onSuccess: response => {
        const advertiser = response?.advertiserById as Advertiser;
        if (advertiser) {
          const typeArray = advertiser.type ? advertiser.type.split(', ') : [];
          let type: typeof ADVERTISER_TYPES = [];
          if (typeArray) {
            type = ADVERTISER_TYPES.filter(option => typeArray.includes(option.value));
          }

          if (advertiser.domains?.length) {
            setLocalDomains(advertiser.domains ?? []);
          }

          setFormInitialValues(prev => ({
            ...prev,
            name: advertiser?.name ?? '',
            type,
            domains: advertiser.domains ?? [],
            customId: advertiser?.customId ?? '',
            isRevenueSharingEnabled:
              advertiser.publisherSharePerc !== null && advertiser.publisherSharePerc !== undefined,
            publisherSharePerc: advertiser.publisherSharePerc?.toFixed(3) as number | undefined,
            status: advertiser.status ?? StatusType.Active,
            parentCompanyId: advertiser.parentCompanyId ?? '',
            parentCompanyName: advertiser.parentCompanyName ?? '',
          }));
        }
      },
    },
  );

  const onSubmit = async (formValues: AdvertiserFormType) => {
    const { isRevenueSharingEnabled, ...values } = formValues;
    let isCompleted;
    delete values.parentCompanyName;
    const requestPayload: AdvertiserInput = {
      ...values,
      parentCompanyId: values.parentCompanyId ?? '',
      ...(isRevenueSharingEnabled && {
        publisherSharePerc: Number(values.publisherSharePerc) || null,
      }),
      type: values.type.map(item => item.value).join(', '),
    };

    if (advertiserId) {
      const response = await advertiserService.updateAdvertiser({
        id: advertiserId,
        advertiser: requestPayload,
      });
      if (response?.data?.updateAdvertiser) {
        showAlert({
          title: 'Advertiser Updated Successfully',
          variant: 'success',
          testId: 'advertiser-update-success-message',
        });
        isCompleted = true;
      }
    } else {
      const response = await advertiserService.createAdvertiser({
        advertiser: requestPayload,
      });
      if (response?.data?.createAdvertiser) {
        showAlert({ title: 'Advertiser Created Successfully', variant: 'success' });
        isCompleted = true;
      }
    }
    if (isCompleted) {
      router.push(ROUTES.ADVERTISERS.BASE);
    } else {
      showAlert({ title: 'Something Went Wrong!', variant: 'danger' });
    }
  };

  const handleCategorySelection = (value: string) => {
    const searchedCategory = ADVERTISER_TYPES.filter(data => data.label.toLowerCase().includes(value.toLowerCase()));
    setCategoryList(searchedCategory);
  };

  const advertiserFormInput = useFormik({
    initialValues: formInitialValues,
    enableReinitialize: true,
    validationSchema: addAdvertiserSchema,
    onSubmit,
  });

  const {
    errors,
    touched,
    values,
    dirty,
    isValid,
    setValues,
    setFieldValue,
    handleChange,
    handleSubmit,
    setFieldTouched,
  } = advertiserFormInput;

  const toggleDrawer = () => {
    setDrawerOpen(prev => !prev);
  };

  const breadcrumbs = [
    { url: ROUTES.ADVERTISERS.BASE, label: 'Advertiser' },
    { label: isEditForm ? 'Edit Advertiser' : 'Create Advertiser' },
  ];

  const categoryColumns = getAdvertiserCategoryColumns();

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
        const originalList = values.domains ?? [];
        const uniqKeywords = uniq(keyword).filter(item => !originalList.includes(item));
        if (uniqKeywords.length) {
          setFieldValue('domains', originalList.concat(uniqKeywords));
          setLocalDomains(prev => uniq(prev.concat(uniqKeywords)));
        }
      }
    }
  };

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <PageHeader
        showBackButton
        title={isEditForm ? 'Edit Advertiser' : 'Create Advertiser'}
        breadcrumbs={breadcrumbs}
        ActionComponent={() => (
          <div className={styles.actions_container}>
            <CarterButton label="Cancel" variant="text-only" type="button" onClick={() => router.back()} />
            <CarterButton
              data-testid={isEditForm ? 'advertiser-save-changes-button' : 'advertiser-create-button'}
              label={isEditForm ? 'Save Changes' : 'Create Advertiser'}
              disabled={!isValid || !dirty}
              type="submit"
              size="small"
            />
          </div>
        )}
      />

      <div className={styles.body_container}>
        <div className={styles.grid_container}>
          <CarterInput
            data-testid="advertiser-name-input"
            id="name"
            type="text"
            labelProps={{
              label: 'Name',
              required: true,
            }}
            error={Boolean(touched.name && !!errors.name)}
            placeholder="Enter name"
            name="name"
            errorMessage={touched.name && !!errors.name ? errors.name : ''}
            value={values.name}
            onChange={handleChange}
          />

          {platformScope.offsite && (
            <Field label="Domains">
              <CarterMultiSelect
                freeSolo
                key={`domains-${multiSelectKey}`}
                placeholder={'Input domains to associate with the advertiser'}
                isOptionEqualToValue={(opt, val) => opt === val}
                value={values.domains ?? []}
                options={localDomains}
                onChange={(e, selected, reason) => {
                  if (reason === 'createOption') {
                    handleSoloInsert(e);
                    setMultiSelectKey(prev => prev + 1);
                  } else {
                    setFieldValue('domains', selected);
                  }
                }}
                renderItem={item => <Typography trimLength={30}>{item}</Typography>}
                maxLength={2048}
                chipProps={{
                  containerProps: {
                    className: styles.chips_wrapper,
                  },
                }}
                inputProps={{
                  helperText: undefined,
                }}
              />
            </Field>
          )}

          <CarterInput
            data-testid="advertiser-custom-id-input"
            id="customId"
            type="text"
            labelProps={{
              label: 'Custom Advertiser Id (Optional)',
            }}
            error={Boolean(touched.customId && !!errors.customId)}
            placeholder="Custom"
            name="customId"
            maxLength={30}
            errorMessage={touched.customId && !!errors.customId ? errors.customId : ''}
            value={values.customId || ''}
            onChange={handleChange}
          />

          <Field label="Category" required errorMessage={touched.type && (errors.type as string)}>
            <TabularAutocomplete
              inputProps={{
                placeholder: "Select the Brand's Category",
              }}
              showHeader={false}
              labelKey="label"
              enableRowSelection
              onSelectionChange={value => {
                setFieldValue('type', value);
              }}
              handleSearch={handleCategorySelection}
              selectedOptions={values.type}
              options={categoryList}
              columns={categoryColumns}
              testId="advertiser-brand-category-input"
              saveButtonTestId="advertiser-save-brand-button"
            />
          </Field>

          <Field label="Revenue Sharing" required>
            <CarterRadioGroup
              value={values.isRevenueSharingEnabled ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              onValueChange={value => {
                setValues(prev => ({
                  ...prev,
                  isRevenueSharingEnabled: value === BOOLEAN_ENUM.YES,
                  publisherSharePerc: undefined,
                }));
              }}
              options={BOOLEAN_OPTIONS}
              radioFirst
            />
          </Field>

          <Field
            label="Parent Company (Optional)"
            RightComponent={() => (
              <CarterButton
                label="Add New"
                type="button"
                className={styles.no_padding}
                icon={<PlusIcon />}
                iconPosition="left"
                size="small"
                variant="text-only"
                onClick={toggleDrawer}
                data-testid="advertiser-add-new-button"
              />
            )}
          >
            <CarterSelect
              options={(parentCompanyList as any) ?? []}
              placeholder="Select Parent Company"
              value={values.parentCompanyId}
              {...(values.parentCompanyId && { fallbackLabel: values.parentCompanyName })}
              width="100%"
              isLoading={isLoadingParentCompany}
              hasMore={Number(totalCount) > Number(parentCompanyList?.length)}
              onLoadMore={handleScroll}
              onSearch={handleSearch}
              onChange={({ target }) => setFieldValue('parentCompanyId', target.value)}
              maxLength="256"
              data-testid="advertiser-parent-company-input"
            />
          </Field>

          <Field label="Revenue Sharing %" required>
            <CarterInput
              data-testid="advertiser-revenue-percentage-input"
              id="publisherSharePerc"
              type="text"
              error={Boolean(touched.publisherSharePerc && !!errors.publisherSharePerc)}
              disabled={!values.isRevenueSharingEnabled}
              placeholder="Fill in the sharing percentage"
              name="publisherSharePerc"
              errorMessage={touched.publisherSharePerc && !!errors.publisherSharePerc ? errors.publisherSharePerc : ''}
              value={
                values.publisherSharePerc !== null && values.publisherSharePerc !== undefined
                  ? values.publisherSharePerc
                  : ''
              }
              onChange={e => {
                const value = e.target.value;
                if (value === '') {
                  handleChange(e);
                  setFieldValue('publisherSharePerc', value, false);
                  setFieldTouched('publisherSharePerc', true, false);
                  return;
                }
                const decimalIndex = value.indexOf('.');
                if (decimalIndex !== -1) {
                  const decimals = value.substring(decimalIndex + 1);
                  if (decimals.length > 3) {
                    const truncatedValue = value.substring(0, decimalIndex + 4);
                    e.target.value = truncatedValue;
                  }
                }
                handleChange(e);
                setFieldValue('publisherSharePerc', e.target.value, false);
                setFieldTouched('publisherSharePerc', true, false);
              }}
            />
          </Field>
        </div>
        <Drawer anchor="right" onClose={toggleDrawer} open={drawerOpen}>
          <AddNewParentDrawer
            title="Add New Parent Company"
            onClose={() => {
              setDrawerOpen(false);
            }}
            onCreate={() => {
              setDrawerOpen(false);
              handleSearch();
            }}
          />
        </Drawer>
      </div>
    </form>
  );
};

export default AdvertiserForm;
