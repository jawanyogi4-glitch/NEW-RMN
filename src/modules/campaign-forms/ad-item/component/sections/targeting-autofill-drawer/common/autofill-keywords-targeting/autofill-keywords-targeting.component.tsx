import { Button, carterColors, CarterSwitch, Chips, Tooltip, Typography } from 'shyftlabs-dsl';
import { AutoTargetingProps } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-auto-targeting-form.helper';
import { CloseIcon, InfoIcon } from '@/lib/icons';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import styles from './autofill-keywords-targeting.module.scss';

interface IAutoFillKeywordsTargeting extends AutoTargetingProps<string> {}

const AutoFillKeywordsTargeting: React.FC<IAutoFillKeywordsTargeting> = props => {
  const {
    autoUpdate,
    exactMatching = [],
    broadMatching = [],
    showFallback = false,
    handleAutoUpdateToggle = () => {},
    handleItemRemove = () => {},
    handleTargetingRemove,
  } = props;
  const isCategoryRemovable = !autoUpdate;
  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Keywords
        </Typography>
        {!showFallback && (
          <div className={styles.header_actions}>
            <div className={styles.switch_wrapper}>
              <CarterSwitch
                checked={!!autoUpdate}
                label="Auto-Update"
                id={'auto-update-keywords'}
                onChange={({ target }) => handleAutoUpdateToggle(target.checked)}
              />
              <Tooltip
                title={
                  <Typography color={carterColors['brand-600']}>
                    When enabled, the system will update keywords <strong>automatically</strong> using{' '}
                    <strong>performance</strong> data.Keep this off to manually control the keywords applied to your
                    creatives.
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
        <WarningBar variant="info" label="Keywords not available for the product selected. Please add it manually." />
      ) : (
        <>
          <div className={styles.data_section}>
            <Typography variant="body-medium" color={carterColors['text-900']}>
              Exact Matching
            </Typography>
            <Chips
              options={exactMatching}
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
              fallback="--"
              onRemove={isCategoryRemovable ? item => handleItemRemove(item, 'broadMatching') : undefined}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default AutoFillKeywordsTargeting;
