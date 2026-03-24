import { AdItemType } from 'types';
import { FormikErrors, FormikTouched, useFormikContext } from 'formik';
import { CreativeFormInput } from '../context/creative-form.provider';
import { useCreativeSizeForAdItem } from '../../ad-item/helper/ad-item-form-list.helper';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import NativeAdForm from './forms/native-ad-form.component';
import ProductAdForm from './forms/product-ad-form.component';
import DisplayAdForm from './forms/display-ad-form.component';
import VideoAdForm from './forms/video-ad-form.component';

interface ICreativeDynamicForm {
  type: AdItemType;
  isCompanionAd?: boolean;
}

const CreativeDynamicForm: React.FC<ICreativeDynamicForm> = props => {
  const { type, isCompanionAd = false } = props;
  const { values, errors, touched, setFieldValue, setValues } = useFormikContext<CreativeFormInput>();
  const { adItem } = useAdItemDetails();

  const { creativeSizeList } = useCreativeSizeForAdItem(
    {
      pageType: adItem?.pageType as Array<string>,
      platformIds: adItem?.platformIds,
      slotType: isCompanionAd ? values.companionAdType : (values.sizeType as any),
    },
    !isCompanionAd,
  );

  switch (type) {
    case AdItemType.NativeFixed:
    case AdItemType.NativeDynamic:
      return (
        <NativeAdForm
          adType={isCompanionAd ? values.companionAdType : (values.sizeType as any)}
          isCompanionAd={isCompanionAd}
          errors={isCompanionAd ? (errors.companionMetadata as FormikErrors<CreativeFormInput>) : errors}
          touched={isCompanionAd ? (touched.companionMetadata as FormikTouched<CreativeFormInput>) : touched}
          values={isCompanionAd ? values.companionMetadata : values}
          setFieldValue={(key, value) => setFieldValue(isCompanionAd ? `companionMetadata.${key}` : key, value)}
          setValues={setValues}
          rootValues={values}
        />
      );
    case AdItemType.Product:
      return (
        <ProductAdForm
          isCompanionAd={isCompanionAd}
          values={isCompanionAd ? values.companionMetadata : values}
          setFieldValue={(key, value) => setFieldValue(isCompanionAd ? `companionMetadata.${key}` : key, value)}
        />
      );
    case AdItemType.Display:
      return (
        <DisplayAdForm
          adSizeOptions={creativeSizeList}
          isCompanionAd={isCompanionAd}
          errors={isCompanionAd ? (errors.companionMetadata as FormikErrors<CreativeFormInput>) : errors}
          touched={isCompanionAd ? (touched.companionMetadata as FormikTouched<CreativeFormInput>) : touched}
          values={isCompanionAd ? values.companionMetadata : values}
          setFieldValue={(key, value) => setFieldValue(isCompanionAd ? `companionMetadata.${key}` : key, value)}
          setValues={setValues}
        />
      );
    case AdItemType.Video:
      return <VideoAdForm />;
    default:
      return null;
  }
};

export default CreativeDynamicForm;
