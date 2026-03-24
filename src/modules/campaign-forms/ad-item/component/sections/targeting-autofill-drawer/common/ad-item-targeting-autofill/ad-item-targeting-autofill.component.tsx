import { CarterAccordion, carterColors, Typography } from 'shyftlabs-dsl';
import { Product } from 'types';
import { RefObject } from 'react';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import { AutoTargetingProps } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting-form.helper';
import AutoFillPageCategoryTargeting from '../autofill-page-category-targeting/autofill-page-category-targeting.component';
import AutoFillKeywordsTargeting from '../autofill-keywords-targeting/autofill-keywords-targeting.component';
import AutoFillConfigureCreative from '../autofill-configure-creative/autofill-configure-creative.component';
import styles from './ad-item-targeting-autofill.module.scss';

interface IAdItemTargetingAutoFill {
  containerRef?: RefObject<HTMLDivElement>;
  pageCategory: AutoTargetingProps<PageCategoryWithExact>;
  keywords: AutoTargetingProps<string>;
  products?: Array<Product>;
  autogenerateCreatives?: boolean;
  warnings?: Record<'keywords' | 'pageCategory', boolean>;
}

const AdItemTargetingAutoFill: React.FC<IAdItemTargetingAutoFill> = props => {
  const { pageCategory, containerRef, keywords, products = [], autogenerateCreatives, warnings } = props;
  return (
    <div ref={containerRef}>
      <CarterAccordion
        variant="secondary"
        backgroundColor={carterColors['brand-100']}
        hoverColor={carterColors['brand-100']}
        contentPadding={0}
        themeProps={{
          container: {
            className: styles.container,
            classes: { region: styles.region },
          },
        }}
        defaultOpen={true}
        title={
          <Typography horizontalPadding="14px" variant="body-semibold" color={carterColors['text-900']}>
            Ad Item Targeting
          </Typography>
        }
      >
        <div className={styles.body_container}>
          <AutoFillPageCategoryTargeting {...pageCategory} showFallback={warnings?.pageCategory} />
          <AutoFillKeywordsTargeting {...keywords} showFallback={warnings?.keywords} />
          {autogenerateCreatives && (
            <AutoFillConfigureCreative
              creativeTargeting={products.map(product => ({ product, name: product.name }))}
              isAdItemTargeting
            />
          )}
        </div>
      </CarterAccordion>
    </div>
  );
};

export default AdItemTargetingAutoFill;
