import { Button, carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import { FormikErrors } from 'formik';
import { SetStateAction, useEffect, useState } from 'react';
import { MinusIcon, PlusIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import styles from '../../styles/common/third-party-trackers.module.scss';
import { CreativeFormInput, useCreativeFormContext } from '../../context/creative-form.provider';

interface IThirdPartyTrackers {
  isCompanionAd?: boolean;
  values: CreativeFormInput;
  setFieldValue: (key: string, value: any) => void;
  setValues: (
    values: SetStateAction<CreativeFormInput>,
    shouldValidate?: boolean,
  ) => Promise<void | FormikErrors<CreativeFormInput>>;
}

const ThirdPartyTrackers: React.FC<IThirdPartyTrackers> = props => {
  const { isCompanionAd, values, setFieldValue, setValues } = props;
  const [isTrackerVisible, setIsTrackerVisible] = useState<boolean>(false);
  const { isViewMode } = useCreativeFormContext();

  useEffect(() => {
    setIsTrackerVisible(!!values.impressionUrl || !!values.clickUrl || !!values.conversionUrl);
  }, [values.impressionUrl, values.clickUrl, values.conversionUrl]);

  return (
    <div className={styles.container}>
      <div className={styles.content_wrapper}>
        <div className={styles.header_wrapper}>
          <Typography fontWeight="Semibold" color={carterColors['text-900']}>
            Third Party Trackers
          </Typography>
          {isTrackerVisible && !isViewMode && (
            <Button
              variant="danger"
              icon={<MinusIcon />}
              size="small"
              iconPosition="left"
              label="Remove Tracker"
              onClick={() => {
                if (isCompanionAd) {
                  setValues(prev => ({
                    ...prev,
                    companionMetadata: {
                      ...prev.companionMetadata,
                      clickUrl: '',
                      impressionUrl: '',
                      conversionUrl: '',
                    },
                  }));
                } else {
                  setValues(prev => ({
                    ...prev,
                    clickUrl: '',
                    impressionUrl: '',
                    conversionUrl: '',
                  }));
                }
                setIsTrackerVisible(false);
              }}
            />
          )}
        </div>
        {isTrackerVisible && (
          <div className={styles.fields_container}>
            <Field label="Impression Tracker">
              <CarterInput
                name="impressionUrl"
                disabled={isViewMode}
                value={values.impressionUrl ?? ''}
                onChange={({ target }) => setFieldValue('impressionUrl', target.value)}
              />
            </Field>
            <Field label="Clicks Tracker">
              <CarterInput
                name="clickUrl"
                disabled={isViewMode}
                value={values.clickUrl ?? ''}
                onChange={({ target }) => setFieldValue('clickUrl', target.value)}
              />
            </Field>
            <Field label="Conversion Tracker">
              <CarterInput
                name="conversionUrl"
                disabled={isViewMode}
                value={values.conversionUrl ?? ''}
                onChange={({ target }) => setFieldValue('conversionUrl', target.value)}
              />
            </Field>
          </div>
        )}
      </div>
      {!isTrackerVisible && !isViewMode && (
        <div className={styles.action_wrapper}>
          <Button
            variant="tertiary"
            label="Trackers"
            icon={<PlusIcon />}
            iconPosition="left"
            size="small"
            onClick={() => setIsTrackerVisible(true)}
          />
        </div>
      )}
    </div>
  );
};

export default ThirdPartyTrackers;
