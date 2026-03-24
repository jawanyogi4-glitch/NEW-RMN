import { Button, carterColors, CarterSwitch, Chips, Tooltip, Typography } from 'shyftlabs-dsl';
import { CloseIcon, InfoIcon } from '@/lib/icons';
import { PageCategoryWithExact } from '@/modules/campaign-forms/ad-item/helper/ad-unit-placement-field.helper';
import { AutoTargetingProps } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting-form.helper';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import styles from './autofill-page-category-targeting.module.scss';

interface IAutoFillPageCategoryTargeting extends AutoTargetingProps<PageCategoryWithExact> {}

const AutoFillPageCategoryTargeting: React.FC<IAutoFillPageCategoryTargeting> = props => {
  const {
    autoUpdate,
    exactMatching = [],
    broadMatching = [],
    handleAutoUpdateToggle = () => {},
    handleItemRemove = () => {},
    handleTargetingRemove,
    showFallback = false,
  } = props;
  const isCategoryRemovable = !autoUpdate;
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Page Category
        </Typography>
        {!showFallback && (
          <div className={styles.header_actions}>
            <div className={styles.switch_wrapper}>
              <CarterSwitch
                checked={!!autoUpdate}
                label="Auto-Update"
                id={'auto-update-page-category'}
                onChange={({ target }) => handleAutoUpdateToggle(target.checked)}
              />
              <Tooltip
                title={
                  <Typography color={carterColors['brand-600']}>
                    When enabled, the system will adjust category targeting <strong>automatically</strong> based on{' '}
                    <strong>creative performance.</strong>You can turn this off to manage category targeting manually.
                  </Typography>
                }
              >
                <InfoIcon size={16} />
              </Tooltip>
            </div>
            {handleTargetingRemove && (
              <Button
                variant="tertiary"
                className={styles.close_icon}
                size="small"
                icon={<CloseIcon />}
                onClick={handleTargetingRemove}
              />
            )}
          </div>
        )}
      </div>

      {showFallback ? (
        <WarningBar variant="info" label="Categories not available for the product selected. Please add it manually." />
      ) : (
        <>
          <div className={styles.data_section}>
            <Typography variant="body-medium" color={carterColors['text-900']}>
              Exact Matching
            </Typography>
            <Chips
              options={exactMatching}
              getLabel={item => item.name}
              fallback="--"
              onRemove={isCategoryRemovable ? item => handleItemRemove(item, 'exactMatching') : undefined}
            />
          </div>
          <div className={styles.data_section}>
            <Typography variant="body-medium" color={carterColors['text-900']}>
              Broad Matching
            </Typography>
            <Chips
              options={broadMatching}
              getLabel={item => item.name}
              fallback="--"
              onRemove={isCategoryRemovable ? item => handleItemRemove(item, 'broadMatching') : undefined}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default AutoFillPageCategoryTargeting;
