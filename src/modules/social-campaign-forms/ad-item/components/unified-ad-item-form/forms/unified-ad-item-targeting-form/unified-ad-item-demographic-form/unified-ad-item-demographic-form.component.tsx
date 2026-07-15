import { useEffect, useMemo } from 'react';
import { useFormikContext } from 'formik';
import { CarterMultiSelect, CarterSelect, CarterSwitch, Typography } from 'shyftlabs-dsl';
import ChipSelectionList from '@/components/chip-selection-list/chip-selection-list.component';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import Field from '@/components/field/field.component';
import { BookCheck } from '@/lib/icons';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import { useUnifiedAdItemDemographicTargeting } from '../../../../../helper/use-unified-ad-item-demographic.helper';
import styles from './unified-ad-item-demographics.module.scss';

const toChipSelectedValues = (fieldValue: unknown): string[] => (Array.isArray(fieldValue) ? fieldValue : []);

const hasEveryOptionSelected = (currentValues: string[], allowedValues: string[]): boolean =>
  allowedValues.length > 0 && allowedValues.every(value => currentValues.includes(value));

/** "All" (null) selects every option, or clears when already fully selected; individual chips pass through. */
const getNextChipFieldValues = (
  selection: string | string[] | null,
  currentValues: string[],
  allowedValues: string[],
): string[] => {
  if (selection !== null) {
    return Array.isArray(selection) ? selection : [selection];
  }

  if (hasEveryOptionSelected(currentValues, allowedValues)) {
    return [];
  }

  return [...allowedValues];
};

interface IUnifiedAdItemDemographicForm {
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}

const UnifiedAdItemDemographicForm: React.FC<IUnifiedAdItemDemographicForm> = ({ handleRemoveTargeting }) => {
  const { isViewMode, isEditMode } = useAdItemFormStatus();
  const { values, initialValues, setFieldValue, touched, errors } = useFormikContext<UnifiedAdItemFormInput>();
  const isActive =
    Number(values?.devices?.length) > 0 ||
    Number(values?.genders?.length) > 0 ||
    Number(values?.languages?.length) > 0 ||
    Number(values?.minAge) > 0 ||
    Number(values?.maxAge) > 0;

  const {
    availableDevices,
    availableGenders,
    languages,
    minAgeRange,
    maxAgeSelectOptions: maxAgeRange,
  } = useUnifiedAdItemDemographicTargeting();

  const allowedDeviceValues = useMemo(() => availableDevices.map(o => o.value), [availableDevices]);
  const allowedGenderValues = useMemo(
    () => availableGenders.filter(o => !o.disabled).map(o => o.value),
    [availableGenders],
  );

  const isAllSelected = values.minAge === null && values.maxAge === null;

  const handleAllAgeSelected = (checked: boolean) => {
    if (checked) {
      setFieldValue('minAge', null);
      setFieldValue('maxAge', null);
    } else {
      setFieldValue('minAge', 18);
      setFieldValue('maxAge', 75);
    }
  };

  useEffect(() => {
    if (allowedDeviceValues.length > 0) {
      const isEmpty = !Array.isArray(values.devices) || values.devices.length === 0;
      if (!isEditMode && isEmpty && !touched.devices) {
        setFieldValue('devices', [...allowedDeviceValues]);
      } else if (Array.isArray(values.devices) && values.devices.length > 0) {
        const filteredDevices = values.devices.filter(d => allowedDeviceValues.includes(d));
        if (JSON.stringify([...filteredDevices].sort()) !== JSON.stringify([...values.devices].sort())) {
          setFieldValue('devices', filteredDevices);
        }
      }
    }
  }, [allowedDeviceValues, isEditMode]);

  useEffect(() => {
    if (allowedGenderValues.length > 0) {
      const isEmpty = !Array.isArray(values.genders) || values.genders.length === 0;
      if (!isEditMode && isEmpty && !touched.genders) {
        setFieldValue('genders', [...allowedGenderValues]);
      } else if (Array.isArray(values.genders) && values.genders.length > 0) {
        const filteredGenders = values.genders.filter(g => allowedGenderValues.includes(g));
        if (JSON.stringify([...filteredGenders].sort()) !== JSON.stringify([...values.genders].sort())) {
          setFieldValue('genders', filteredGenders);
        }
      }
    }
  }, [allowedGenderValues, isEditMode]);

  const handleGenderSelect = (selection: string | string[] | null) => {
    setFieldValue(
      'genders',
      getNextChipFieldValues(selection, toChipSelectedValues(values.genders), allowedGenderValues),
    );
  };

  const handleDeviceSelect = (selection: string | string[] | null) => {
    setFieldValue(
      'devices',
      getNextChipFieldValues(selection, toChipSelectedValues(values.devices), allowedDeviceValues),
    );
  };

  return (
    <FormCardLayout
      headerProps={{
        icon: <BookCheck />,
        title: 'Select Demographics',
        subTitle: 'Select Age range, Gender, Device and Languages',
      }}
      collapseProps={{
        onDismiss: () => handleRemoveTargeting('userLevel'),
        showAddRemoveActions: true,
        isActive,
        defaultExpanded:
          Number(initialValues.devices?.length) > 0 ||
          Number(initialValues.genders?.length) > 0 ||
          Number(initialValues.languages?.length) > 0 ||
          Number(initialValues.minAge) > 0 ||
          Number(initialValues.maxAge) > 0,
      }}
    >
      <div className={styles.container}>
        <div className={styles.row_wrapper}>
          <Field label="Gender" fullWidth errorMessage={touched.genders && errors.genders}>
            <ChipSelectionList
              mode="multiple"
              includeAllOption
              options={availableGenders}
              selected={toChipSelectedValues(values.genders)}
              onSelect={handleGenderSelect}
            />
          </Field>

          <Field label="Device" fullWidth errorMessage={touched.devices && errors.devices}>
            <ChipSelectionList
              mode="multiple"
              includeAllOption
              options={availableDevices}
              selected={toChipSelectedValues(values.devices)}
              onSelect={handleDeviceSelect}
            />
          </Field>
        </div>

        <div className={styles.row_wrapper}>
          <Field
            label="Age"
            fullWidth
            errorMessage={touched.minAge && errors.minAge}
            RightComponent={() => {
              return (
                <div className={styles.switch_container}>
                  <CarterSwitch
                    id="select-all-age"
                    label="All Age Groups"
                    name="select-all-age"
                    checked={isAllSelected}
                    size="small"
                    disabled={isViewMode}
                    onChange={e => handleAllAgeSelected(e.target.checked)}
                  />
                </div>
              );
            }}
          >
            <div className={styles.age_select_wrapper}>
              <CarterSelect
                options={minAgeRange}
                disabled={values?.minAge === null && values.maxAge === null}
                value={values.minAge}
                id="ageMin"
                readOnly
                clearable={false}
                placeholder={values?.minAge === null ? '18' : 'Min Age'}
                onChange={({ target }) => {
                  const newMinAge = Number(target.value);
                  setFieldValue('minAge', newMinAge);
                  // Reset max age if it's now less than or equal to the new min age
                  if (values.maxAge && values.maxAge <= newMinAge) {
                    setFieldValue('maxAge', null);
                  }
                }}
              />
              <Typography>-</Typography>
              <CarterSelect
                options={maxAgeRange}
                disabled={values?.minAge === null && values.maxAge === null}
                value={values.maxAge}
                id="ageMax"
                readOnly
                clearable={false}
                placeholder={values?.maxAge === null ? '75+' : 'Max Age'}
                onChange={({ target }) => {
                  const newMaxAge = Number(target.value);
                  setFieldValue('maxAge', newMaxAge);
                  // Reset min age if it's now greater than or equal to the new max age
                  if (newMaxAge !== 0 && values.minAge && values.minAge >= newMaxAge) {
                    setFieldValue('minAge', null);
                  }
                }}
              />
            </div>
          </Field>

          <Field label="Languages" fullWidth errorMessage={touched.languages && errors.languages}>
            <CarterMultiSelect
              options={languages?.map(item => item.code) || []}
              value={values.languages}
              disabled={isViewMode}
              fullWidth
              isOptionEqualToValue={(opt, val) => opt === val}
              onChange={(_, selected) => {
                setFieldValue('languages', selected);
              }}
              renderItem={item => {
                const language = languages?.find(lang => lang.code === item);
                return <Typography>{language?.name || item}</Typography>;
              }}
            />
          </Field>
        </div>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemDemographicForm;
