import { CarterInput } from 'shyftlabs-dsl';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import Field from '@/components/field/field.component';
import styles from '../../styles/forms/product-ad-form.module.scss';
import LinkedProducts from '../common/linked-product.component';
import { CreativeFormInput, useCreativeFormContext } from '../../context/creative-form.provider';

interface IProductAdForm {
  isCompanionAd?: boolean;
  values: CreativeFormInput;
  setFieldValue: (key: string, value: any) => void;
}

const ProductAdForm: React.FC<IProductAdForm> = props => {
  const { isCompanionAd = false, values, setFieldValue } = props;
  const { isViewMode } = useCreativeFormContext();
  return (
    <div className={styles.container}>
      <Field label="Alternate Text" fullWidth>
        <CarterInput
          placeholder="Alternate Text"
          name="alternateText"
          disabled={isViewMode}
          value={values.alternateText as string}
          onChange={({ target }) => setFieldValue('alternateText', target.value)}
        />
      </Field>
      <div className={styles.preview_container}>
        <CreativePreview content={values.contentUrl ?? ''} />
        <LinkedProducts isCompanionAd={isCompanionAd} />
      </div>
    </div>
  );
};

export default ProductAdForm;
