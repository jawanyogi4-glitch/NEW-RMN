import { useFormikContext } from 'formik';
import React from 'react';
import { CarterInput, CarterMultiSelect, Typography, carterColors, CarterSelect, CarterAccordion } from 'shyftlabs-dsl';
import { AdSlot, YieldGroupDealType } from 'types';
import { YieldFormInput } from '@/modules/yield/yield-helpers/yield.interface';
import Field from '@/components/field/field.component';
import { AD_PRIORITY_OPTIONS, AD_TYPE_OPTIONS } from '@/common/picker-options';
import { useAdTagsForYieldGroup, useSSPListForYieldForm } from '@/modules/yield/yield-helpers/yield-form.helper';
import { useYieldFormStatus } from '../context/yield-form.provider';
import styles from './yield-configuration.module.scss';

const YieldConfiguration = () => {
  const { isViewMode } = useYieldFormStatus();
  const { values, touched, errors, handleChange, setFieldValue, setValues } = useFormikContext<YieldFormInput>();
  const { list: SSPList, isLoading: isLoadingSSP } = useSSPListForYieldForm();
  const {
    list: adTagList,
    isLoading: isLoadingAdTags,
    resetPage: handleAdTagPageReset,
    handleScroll: handleAdTagsScroll,
    handleSearch: handleAdTagsSearch,
  } = useAdTagsForYieldGroup(values.adType ? { slotType: values.adType } : undefined);

  return (
    <CarterAccordion
      title={
        <Typography horizontalPadding="16px" variant="body-large-semibold" color={carterColors['text-900']}>
          Configuration
        </Typography>
      }
      headerHeight="56px"
      variant="secondary"
      backgroundColor={carterColors.white}
      defaultOpen
    >
      <div className={styles.container}>
        <div className={styles.details_container}>
          <div className={styles.header_section_wrapper}>
            <div>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Yield Group Details
              </Typography>
              <Typography>Set precise displaying details for your Yield Group.</Typography>
            </div>

            <div className={styles.section_wrapper_item}>
              <Field label="Yield Group Name" required fullWidth errorMessage={touched.name && errors.name}>
                <CarterInput
                  id="name"
                  disabled={isViewMode}
                  maxLength={256}
                  value={values.name}
                  onChange={handleChange}
                  width="50%"
                />
              </Field>
            </div>
          </div>
          <div className={styles.header_section_wrapper_ad_format} style={{}}>
            <div>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Ad Format
              </Typography>
              <Typography>Select a style and presentation for the Ad *.</Typography>
            </div>

            <Field label="Deal Type" required errorMessage={touched.dealType && errors.dealType} fullWidth>
              <CarterSelect
                options={Object.entries(YieldGroupDealType).map(([_key, value]) => ({
                  label: value,
                  value: value,
                }))}
                name="Deal Type"
                placeholder="Deal Type"
                width="50%"
                disabled={isViewMode}
                value={values.dealType}
                onChange={({ target }) => setFieldValue('dealType', target.value)}
              />
            </Field>
          </div>

          <div className={styles.header_section_wrapper_ad_configs}>
            <Field label="Select Ad type" required errorMessage={touched.adType && errors.adType} fullWidth>
              <CarterSelect
                options={AD_TYPE_OPTIONS}
                name="adType"
                placeholder="Select Ad Type"
                width="50%"
                disabled={isViewMode}
                value={values.adType}
                onChange={({ target }) => {
                  handleAdTagPageReset();
                  setValues(prev => ({
                    ...prev,
                    adType: target.value,
                    adTagIds: [],
                  }));
                }}
              />
            </Field>
            <div>
              <Field label="Select Ad Tags" fullWidth required errorMessage={touched.adTagIds && errors.adTagIds}>
                <CarterMultiSelect
                  options={adTagList}
                  value={values.adTagIds}
                  placeholder="Select Ad Tags"
                  disabled={isViewMode}
                  loading={isLoadingAdTags}
                  isOptionEqualToValue={(opt, val) => Number(opt.id) === Number(val.id)}
                  handleSearch={handleAdTagsSearch}
                  handleScroll={handleAdTagsScroll}
                  getOptionLabel={item => (item as AdSlot)?.name as string}
                  onChange={(_e, selected) => setFieldValue('adTagIds', selected)}
                  renderItem={item => <Typography trimLength={30}>{item.name}</Typography>}
                />
              </Field>
            </div>
            {/* do nto have support in API */}
            {/* <Field label="Ad Size" required errorMessage={touched.adTagIds && errors.adTagIds}>
              <CarterInput
                id="adTagIds"
                disabled={isViewMode}
                value={values.adTagIds}
                onChange={handleChange}
                placeholder="Enter Ad Unit"
              />
            </Field> */}
          </div>

          <div className={styles.ssp_wrapper}>
            <Field label="SSP Linked" required errorMessage={touched.linkedSSPIds && errors.linkedSSPIds} fullWidth>
              <CarterMultiSelect
                options={SSPList ?? []}
                disabled={isViewMode}
                loading={isLoadingSSP}
                placeholder="Select SSPs to Link"
                value={values.linkedSSPIds}
                style={{
                  border: `1px solid ${carterColors['grey-400']}`,
                }}
                isOptionEqualToValue={(opt, val) => opt.value === val.value}
                chipProps={{
                  getChipStyle: () => ({
                    border: `1px solid ${carterColors['grey-400']}`,
                  }),
                }}
                renderItem={item => <Typography trimLength={20}>{item.label}</Typography>}
                onChange={(_event, selected) => setFieldValue('linkedSSPIds', selected)}
              />
            </Field>
          </div>

          <div className={styles.additional_fields}>
            <Field
              label="Add iframeBuster links"
              fullWidth
              errorMessage={touched.iframeBusterLinks && errors.iframeBusterLinks}
            >
              <CarterInput
                id="iframeBusterLinks"
                disabled={isViewMode}
                value={values.iframeBusterLinks}
                onChange={handleChange}
                placeholder="Enter iframeBuster links"
              />
            </Field>
            <Field label="Priority" required errorMessage={touched.priority && errors.priority} fullWidth>
              <CarterSelect
                options={AD_PRIORITY_OPTIONS}
                name="priority"
                placeholder="Select Priority"
                width="100%"
                disabled={isViewMode}
                readOnly
                value={values.priority}
                onChange={({ target }) => setFieldValue('priority', target.value)}
              />
            </Field>
            <Field label="PMP ID (optional)" fullWidth errorMessage={touched.pmpDealId && errors.pmpDealId}>
              <CarterInput
                id="pmpDealId"
                disabled={isViewMode}
                value={values.pmpDealId}
                onChange={handleChange}
                placeholder="Enter PMP Deal ID"
              />
            </Field>
            <Field label="PD deal ID (optional)" fullWidth errorMessage={touched.pdDealId && errors.pdDealId}>
              <CarterInput
                id="pdDealId"
                disabled={isViewMode}
                value={values.pdDealId}
                onChange={handleChange}
                placeholder="Enter PD Deal ID"
              />
            </Field>
          </div>
        </div>
      </div>
    </CarterAccordion>
  );
};

export default YieldConfiguration;
