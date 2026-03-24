import { CarterAccordion, carterColors, Typography } from 'shyftlabs-dsl';
import { FormikErrors } from 'formik';
import { RefObject } from 'react';
import {
  TAutoFillForm,
  TCreativeTargeting,
} from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting-form.helper';
import AutoFillConfigureCreative from '../autofill-configure-creative/autofill-configure-creative.component';
import styles from './creative-targeting-autofill.module.scss';

interface ICreativeTargetingAutoFill {
  containerRef?: RefObject<HTMLDivElement>;
  productsInput?: Array<TCreativeTargeting>;
  errors?: FormikErrors<TAutoFillForm>;
  warnings?: Array<{ id: string; warning: Record<'keywords' | 'pageCategory', boolean> }>;
  handleCreativeTargetingUpdate: (creative: TCreativeTargeting) => void;
}

const CreativeTargetingAutoFill: React.FC<ICreativeTargetingAutoFill> = props => {
  const { containerRef, productsInput = [], warnings = [], errors, handleCreativeTargetingUpdate } = props;
  return (
    <div ref={containerRef}>
      <CarterAccordion
        variant="secondary"
        backgroundColor={carterColors['brand-100']}
        hoverColor={carterColors['brand-100']}
        contentPadding={0}
        themeProps={{
          container: { className: styles.container, classes: { region: styles.region }, ref: containerRef },
        }}
        expanded={true}
        title={
          <Typography horizontalPadding="14px" variant="body-semibold" color={carterColors['text-900']}>
            Creative Level Targeting
          </Typography>
        }
      >
        <div className={styles.body_container}>
          <div className={styles.msg_wrapper}>
            <Typography variant="caption-regular">
              <strong>Note:</strong> Once you <strong>auto-generate</strong> initial targeting based on the selected
              products. You can choose to <strong>auto-optimize</strong>
              category and/or keyword targeting using the toggles provided below. <strong>Manual targeting</strong> will
              be <strong>disabled</strong> for any section where <strong>auto-optimization</strong> is{' '}
              <strong>enabled</strong>. Just add creative names for each product and you're good to go.
            </Typography>
          </div>
        </div>
        <AutoFillConfigureCreative
          creativeTargeting={productsInput}
          errors={errors}
          handleUpdate={handleCreativeTargetingUpdate}
          warnings={warnings}
        />
      </CarterAccordion>
    </div>
  );
};

export default CreativeTargetingAutoFill;
