import { FormikErrors, FormikTouched, useFormikContext } from 'formik';
import { carterColors, CarterInput, CarterSelect, Typography } from 'shyftlabs-dsl';
import { SetStateAction, useRef } from 'react';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import Field from '@/components/field/field.component';
import { useAdItemDetails } from '@/modules/campaign-forms/contexts/ad-item-details.provider';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { SelectList } from '@/types/common';
import { closeDialog, showDialog } from '@/redux/actions';
import { TFileUploadActions } from '@/components/button/file-upload.component';
import logger from '@/common/logger';
import styles from '../../styles/forms/display-ad-form.module.scss';
import LinkedProducts from '../common/linked-product.component';
import { CreativeFormInput, useCreativeFormContext } from '../../context/creative-form.provider';
import MediaPicker from '../common/media-picker.component';
import ThirdPartyTrackers from '../common/third-party-trackers.component';
import { validateCreativeSize } from '../../helper/creative-form.helper';

interface IDisplayAdForm {
  adSizeOptions?: Array<SelectList>;
  isCompanionAd?: boolean;
  values: CreativeFormInput;
  errors?: FormikErrors<CreativeFormInput>;
  touched?: FormikTouched<CreativeFormInput>;
  setFieldValue: (key: string, value: any) => void;
  setValues: (
    values: SetStateAction<CreativeFormInput>,
    shouldValidate?: boolean,
  ) => Promise<void | FormikErrors<CreativeFormInput>>;
}

const DisplayAdForm: React.FC<IDisplayAdForm> = props => {
  const { adSizeOptions = [], isCompanionAd, values, errors = {}, touched = {}, setFieldValue, setValues } = props;
  const { client } = useConfigs();
  const mediaPickerRef = useRef<TFileUploadActions>(null);
  const { adItem } = useAdItemDetails();
  const { submitCount } = useFormikContext<CreativeFormInput>();
  const { isViewMode } = useCreativeFormContext();
  const adSizeArray = adItem?.adSize?.map(item => ({ label: item ?? '', value: item ?? '' })) ?? [];

  const handleAdSizeChange = (selectedAdSize: string) => {
    setFieldValue('adSize', selectedAdSize);
    if (selectedAdSize) {
      const [width, height] = selectedAdSize.split('x');
      if (values.contentUrl) {
        validateCreativeSize(values.contentUrl, { width: Number(width), height: Number(height) })
          .then(response => {
            if (!response.isAspectRatioMatch) {
              showDialog({
                title: 'Ad Size Dimensions Mismatch',
                variant: 'warning',
                description:
                  'The media you have selected does not appear to be matching with the ad-size selected. Are you sure you want to proceed ?',
                confirmButtonProps: {
                  label: 'Yes, Continue',
                  onClick: () => {},
                },
                onClose: closeDialog,
                rejectButtonProps: {
                  label: 'Select Another Image',
                  onClick: () => {
                    if (mediaPickerRef.current) {
                      mediaPickerRef.current.triggerFileSelection();
                    }
                  },
                },
              });
            }
          })
          .catch(error => {
            logger.error(error?.message);
          });
      }
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.section}>
        <Field label="Ad Size" required errorMessage={(touched.adSize || submitCount > 0) && errors.adSize}>
          <CarterSelect
            width="100%"
            placeholder="Select Ad Size"
            options={isCompanionAd ? adSizeOptions : adSizeArray}
            disabled={!isCompanionAd && isViewMode}
            readOnly
            value={values.adSize}
            onChange={({ target }) => handleAdSizeChange(target.value)}
          />
        </Field>
        <Field
          label="Upload Creative"
          required
          errorMessage={(touched.contentUrl || submitCount > 0) && errors.contentUrl}
        >
          <MediaPicker
            ref={mediaPickerRef}
            contentUrl={values.contentUrl ?? ''}
            disabled={isViewMode}
            onMediaSelect={imageUrl => setFieldValue('contentUrl', imageUrl)}
            validations={{
              adSize: values.adSize,
            }}
          />
        </Field>
        <div>
          <Field
            label="Click through Link"
            errorMessage={(touched.clickThroughUrl || submitCount > 0) && errors.clickThroughUrl}
          >
            <CarterInput
              value={values.clickThroughUrl ?? ''}
              name="clickThroughUrl"
              disabled={isViewMode}
              maxLength={3048}
              onChange={({ target }) => setFieldValue('clickThroughUrl', target.value)}
              placeholder="Enter a Link"
            />
          </Field>
          <Typography fontSize="xs" verticalPadding="8px" color={carterColors['text-400']}>
            Click through link shall be within the {client?.name} domain
          </Typography>
        </div>
        <Field
          label="Alternate Text"
          fullWidth
          errorMessage={(touched.alternateText || submitCount > 0) && errors.alternateText}
        >
          <CarterInput
            placeholder="Alternate Text"
            name="alternateText"
            disabled={isViewMode}
            value={values.alternateText ?? ''}
            onChange={({ target }) => setFieldValue('alternateText', target.value)}
          />
        </Field>
        <ThirdPartyTrackers
          isCompanionAd={isCompanionAd}
          setFieldValue={setFieldValue}
          setValues={setValues}
          values={values}
        />
      </div>
      <div className={styles.section}>
        <CreativePreview content={values.contentUrl ?? ''} />
        <LinkedProducts isCompanionAd={isCompanionAd} />
      </div>
    </div>
  );
};

export default DisplayAdForm;
