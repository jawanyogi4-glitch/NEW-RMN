import { useFormik } from 'formik';
import { useMemo, useState } from 'react';
import { Button, Card, PageHeader, RadioGroup, Select, Typography, carterColors } from 'carter-dsl';
import PageTypeService from '@/services/page-type/page-type.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import { addPageCategorySchema } from '@/common/schemas/account-settings.yup';
import { RotateCcw, SearchIcon } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import {
  ADVERTISER_ACCESS_OPTIONS,
  AdvertiserOption,
  usePageTypeAclFormHelpers,
} from './hooks/use-page-type-acl-form.hook';
import styles from './page-type-acl-form.module.scss';

const PageTypeACLForm: NextPageWithLayout = () => {
  const pageTypeService = useMemo(() => new PageTypeService(), []);
  const [categoryID, setCategoryID] = useState('');

  const { errors, setFieldValue, setValues, values, handleSubmit, resetForm, dirty, isValid } = useFormik({
    initialValues: {
      name: '',
      platformId: '',
      advertiserEligible: true,
      advertiserIds: [] as AdvertiserOption[],
    },
    validationSchema: addPageCategorySchema,
    onSubmit: async formValues => {
      if (!formValues.advertiserEligible && !formValues.advertiserIds.length) {
        showAlert({ title: 'Please select at least one advertiser', variant: AlertVariant.WARNING });
        return;
      }
      try {
        const response = await pageTypeService.updatePageType(categoryID, {
          name: formValues.name,
          platformId: formValues.platformId,
          advertiserEligible: formValues.advertiserEligible,
          advertiserIds: formValues.advertiserIds.map(el => el.value),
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

  const {
    isViewOnly,
    platformList,
    pageTypeOptions,
    advertiserList,
    advertiserTotalCount,
    isAdvertiserLoading,
    loadPlatforms,
    loadAdvertisers,
    handlePlatformChange,
    handleAdvertiserChange,
    handleAdvertiserSearch,
    handleAdvertiserPagination,
    handleAccessChange,
  } = usePageTypeAclFormHelpers({ values, setValues, setFieldValue, setCategoryID });

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <PageHeader
        title="Platform Settings"
        description="Configure platform and page-type access for advertisers."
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
            Platform
          </Typography>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            Set the platform and page type this configuration applies to.
          </Typography>
        </div>

        <div className={styles.form_row}>
          <Select
            type="single"
            label={{ label: 'Platform' }}
            placeholder="Select platform"
            disabled={isViewOnly}
            readOnly
            value={values.platformId}
            onValueChange={handlePlatformChange}
            helperText={errors.platformId}
            validationState={errors.platformId ? 'error' : 'none'}
            list={
              {
                options: platformList,
                totalCount: platformList.length,
                onOpen: loadPlatforms,
              } as never
            }
          />
          <Select
            type="single"
            label={{ label: 'Page Type' }}
            placeholder="Select Page-type"
            disabled={!values.platformId || isViewOnly}
            readOnly
            value={values.name}
            onValueChange={value => setFieldValue('name', value)}
            helperText={errors.name}
            validationState={errors.name ? 'error' : 'none'}
            list={
              {
                options: pageTypeOptions,
                totalCount: pageTypeOptions.length,
              } as never
            }
          />
        </div>

        <div className={styles.access_section}>
          <div className={styles.section_header}>
            <Typography variant="body-large" color={carterColors['text-primary']} className={styles.section_title}>
              Limiting access
            </Typography>
            <Typography variant="label-default" color={carterColors['text-tertiary']}>
              Choose whether all advertisers can access this, or only specific ones.
            </Typography>
          </div>

          <RadioGroup
            name="advertiserEligible"
            orientation="horizontal"
            variant="container"
            disabled={isViewOnly || !values.platformId || !values.name}
            value={values.advertiserEligible ? 'true' : 'false'}
            options={ADVERTISER_ACCESS_OPTIONS}
            onValueChange={handleAccessChange}
          />

          {!values.advertiserEligible && (
            <div className={styles.advertiser_select}>
              <Select
                type="multi"
                placeholder="Search Advertisers"
                leadingIcon={<SearchIcon size={16} />}
                disabled={isViewOnly || !values.platformId || !values.name}
                value={values.advertiserIds.map(item => item.value)}
                knownOptions={values.advertiserIds}
                onValueChange={handleAdvertiserChange}
                list={
                  {
                    options: advertiserList,
                    totalCount: advertiserTotalCount,
                    loading: isAdvertiserLoading,
                    onOpen: loadAdvertisers,
                    onSearch: handleAdvertiserSearch,
                    onLoadMore: handleAdvertiserPagination,
                  } as never
                }
              />
            </div>
          )}
        </div>
      </Card>
    </form>
  );
};

PageTypeACLForm.getLayout = page => <InternalLayout head={{ title: 'Platform Settings' }}>{page}</InternalLayout>;

export default PageTypeACLForm;
