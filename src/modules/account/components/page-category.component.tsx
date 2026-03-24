import { useFormik, FormikTouched } from 'formik';
import { LegacyRef, useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { AdvertisersQueryVariables } from 'types';
import {
  carterColors,
  CarterRadioGroup,
  CarterSelect,
  Typography,
  createColumnHelper,
  TabularAutocomplete,
} from 'shyftlabs-dsl';
import Field from '@/components/field/field.component';
import usePlatform from '@/contexts/platform/platform.hook';
import PageTypeService from '@/services/page-type/page-type.service';
import useUser from '@/contexts/user-data/user-data.hook';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import { addPageCategorySchema } from '@/common/schemas/account-settings.yup';
import styles from '../styles/page-category.module.scss';
import { getAdvertiserAccessOptions } from '../helper/global-settings.helper';

const PageCategory = (props: {
  isViewOnly?: boolean;
  formRef?: LegacyRef<HTMLFormElement>;
  onFormStatusChange?: (isDirty: boolean, touchedFields: FormikTouched<any>) => void;
}) => {
  const { isViewOnly, formRef } = props;
  const pageTypeService = useMemo(() => new PageTypeService(), []);
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const [categoryID, setCategoryID] = useState<string>('');
  const { user } = useUser();
  const [advertiserList, setAdvertiserList] = useState<any[]>([]);
  const [loadPlatformsData, setLoadPlatformsData] = useState<boolean>(false);
  const [loadAdvertisersData, setLoadAdvertisersData] = useState<boolean>(false);

  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      userId: !user?.allowAllAdvertisers ? user?.id : undefined,
    },
    sort: '+name',
  });

  const pageCategoryForm = useFormik({
    initialValues: {
      name: '',
      platformId: '',
      advertiserEligible: true,
      advertiserIds: [] as any[],
    },
    validationSchema: addPageCategorySchema,
    onSubmit: async values => {
      if (!values.advertiserEligible && !values.advertiserIds.length) {
        showAlert({ title: 'Please select at least one advertiser', variant: AlertVariant.WARNING });
        return;
      }
      try {
        const advertiserIds: string[] = [];
        values.advertiserIds.forEach((el: any) => {
          advertiserIds.push(el.value ?? el.id);
        });

        const response = await pageTypeService.updatePageType(categoryID, {
          name: values.name,
          platformId: values.platformId,
          advertiserEligible: values.advertiserEligible,
          advertiserIds,
        });

        if (response.data?.updatePageTypeMapping) {
          showAlert({ title: 'Page Type Updated Successfully', variant: AlertVariant.SUCCESS });
        }
      } catch (error) {
        logger.error(error);
        showAlert({ title: 'Failed to update', variant: 'danger' });
      }
    },
  });

  const { errors, setFieldValue, setValues, values, touched, dirty } = pageCategoryForm;

  const platformList = usePlatform({ blockAPI: !loadPlatformsData, silent: true });

  const { data: advertiserData, isLoading } = useSWR(
    { ...advertiserFilters, loadAdvertisersData },
    payload => (payload.loadAdvertisersData ? advertiserService.getAllAdvertisers(payload, { silent: true }) : null),
    {
      onSuccess: response => {
        const advertiserListData =
          response?.data?.advertisers?.content?.map(item => ({
            label: item?.name,
            value: item?.id,
          })) || [];
        setAdvertiserList(prev =>
          advertiserFilters.page === 1 ? advertiserListData : unionBy(prev, advertiserListData, 'value'),
        );
      },
    },
  );

  const { data: pageTypeData } = useSWR({ key: 'page-type-mappings', platformId: values.platformId }, payload =>
    values.platformId
      ? pageTypeService.getPageTypeListWithId(
          {
            filters: {
              platformId: payload.platformId,
            },
          },
          { silent: true },
        )
      : null,
  );

  const pageTypeOptions =
    pageTypeData?.pageTypeMappings?.content?.map((item: any) => ({ label: item.name, value: item.name })) ?? [];

  useEffect(() => {
    async function fetchPageTypeData() {
      if (pageTypeData?.pageTypeMappings?.content) {
        const selectedPageType = pageTypeData?.pageTypeMappings?.content.find((item: any) => item.name === values.name);
        if (selectedPageType) {
          const updatedData = await pageTypeService.getPageTypeListById({ id: selectedPageType?.id ?? '' });
          const selectedAdvertiserData = updatedData?.pageTypeMappingById?.advertisersMapping?.map(item => ({
            label: item?.advertiserName,
            value: item?.id.toString(),
          }));
          setValues(prev => ({
            ...prev,
            advertiserIds: selectedAdvertiserData ?? [],
            advertiserEligible: !(selectedAdvertiserData && selectedAdvertiserData.length > 0),
          }));
          setCategoryID(selectedPageType?.id ?? '');
        }
      }
    }

    fetchPageTypeData();
  }, [values.name]);

  useEffect(() => {
    props.onFormStatusChange?.(dirty, touched);
  }, [dirty, touched]);

  const handleAdvertiserSearch = (name?: string) => {
    if (name !== advertiserFilters.filters?.name) {
      setAdvertiserFilters(prev => ({
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          name,
        },
      }));
    }
  };

  const handleAdvertiserPagination = () => {
    const doesNextAdvertiserPageExist = Number(advertiserData?.data?.advertisers?.totalCount) > advertiserList.length;
    if (doesNextAdvertiserPageExist) {
      setAdvertiserFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const handleFieldValue = (field: string, value: any) => {
    setValues(prev => ({
      ...prev,
      name: '',
      advertiserIds: [],
      [field]: value,
    }));
  };

  const onFocusPlatformDropdownHandler = () => {
    if (!loadPlatformsData) {
      setLoadPlatformsData(true);
    }
  };

  const onFocusAdvertiserDropdownHandler = () => {
    if (!loadAdvertisersData) {
      setLoadAdvertisersData(true);
    }
  };

  const columnHelper = createColumnHelper<any>();

  const columns = [
    columnHelper.accessor('label', {
      header: 'Name',
      cell: info => info.getValue(),
    }),
  ];

  const advertiserAccessOptions = getAdvertiserAccessOptions({
    advertiserEligible: values.advertiserEligible,
    isViewOnly,
    styles: {
      main_class_active: styles.main_class_active,
      main_class_inactive: styles.main_class_inactive,
    },
  });

  return (
    <form ref={formRef} className={styles.container} onSubmit={pageCategoryForm.handleSubmit}>
      <Typography variant="body-regular" color={carterColors['text-900']}>
        Platform
      </Typography>
      <div className={styles.field_wrapper}>
        <CarterSelect
          onFocus={onFocusPlatformDropdownHandler}
          name="platform"
          id="platform"
          label="Platform"
          placeholder="Select Platform"
          width="100%"
          options={platformList as any}
          errorMessage={errors.platformId}
          disabled={isViewOnly}
          value={values.platformId}
          onChange={value => handleFieldValue('platformId', value.target.value)}
          data-testid="platform-select"
        />
        <CarterSelect
          id="page-type"
          value={values.name}
          label="Page Type"
          placeholder="Select Page-type"
          width="100%"
          disabled={values.platformId === '' || isViewOnly}
          errorMessage={errors.name}
          options={pageTypeOptions}
          onChange={value => setFieldValue('name', value.target.value)}
          data-testid="pageType-input"
        />
      </div>
      <div className={styles.field_wrapper}>
        <Field label="Limiting access">
          <div>
            <CarterRadioGroup
              value={values.advertiserEligible ? 'true' : 'false'}
              disabled={isViewOnly}
              options={advertiserAccessOptions}
              radioFirst
              onValueChange={value => {
                setValues(prev => ({
                  ...prev,
                  advertiserEligible: value === 'true',
                  advertiserIds: [],
                }));
              }}
              className={styles.radio_container} // Added className from ReportRadioGroup
            />
            {!values.advertiserEligible && (
              <TabularAutocomplete
                testId="advertiser-list"
                options={advertiserList.map(item => ({
                  id: item.value,
                  name: item.label,
                  ...item,
                }))}
                showHeader={false}
                columns={columns}
                loading={isLoading}
                onScroll={handleAdvertiserPagination}
                handleSearch={handleAdvertiserSearch}
                selectedOptions={values.advertiserIds.map(item => ({
                  id: item.value,
                  name: item.label,
                  ...item,
                }))}
                onSelectionChange={newList => {
                  const transformedList = newList.map(item => ({
                    value: item.id,
                    label: item.name,
                  }));
                  setFieldValue('advertiserIds', transformedList);
                }}
                mode="multiple"
                enableRowSelection
                inputProps={{
                  placeholder: 'Search advertisers',
                  onFocus: onFocusAdvertiserDropdownHandler,
                }}
              />
            )}
          </div>
        </Field>
      </div>
    </form>
  );
};

export default PageCategory;
