import { carterColors, Chips, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useMemo } from 'react';
import YieldService from '@/services/yield/yield.service';
import { sortArrayV2, toTitleCase } from '@/common/helpers';
import styles from './yield-id-targeting.module.scss';

const YieldIdTargeting = (props: any) => {
  const { id } = props as { id: string };
  const yieldService = useMemo(() => new YieldService(), []);
  const { data } = useSWR({ key: 'yield-details-by-id', id }, payload =>
    payload.id ? yieldService.getYieldGroupById({ id: payload.id }) : undefined,
  );
  const yieldGroup = data?.yieldGroupById;

  return (
    <div className={styles.container}>
      <Typography variant="h3-semibold" color={carterColors['text-900']} horizontalPadding="8px" verticalPadding="18px">
        Targeting Configuration
      </Typography>
      <div className={styles.card_container_wrapper}>
        <div className={styles.card_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Page Category
          </Typography>
          <Chips
            className={styles.chip_item}
            options={sortArrayV2(yieldGroup?.pageCategoryMapping?.map(item => item?.name ?? '') ?? [])}
            fallback="--"
          />
        </div>
      </div>
      <div className={styles.card_container_wrapper}>
        <div className={styles.card_container}>
          <Typography variant="subtitle-bold" color={carterColors['text-900']}>
            Keywords
          </Typography>
          <div className={styles.card_content}>
            <div className={`${styles.audience_sub_section} ${styles.margin_bottom}`}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                {toTitleCase(yieldGroup?.keywordType as string)}
              </Typography>
              <Chips className={styles.chip_item} options={sortArrayV2(yieldGroup?.keywords ?? [])} fallback="--" />
            </div>
            {yieldGroup?.excludedKeywordType && (
              <div className={styles.audience_sub_section}>
                <Typography variant="body-medium" color={carterColors['text-900']}>
                  {toTitleCase(yieldGroup?.excludedKeywordType as string)}
                </Typography>
                <Chips
                  className={styles.chip_item}
                  options={sortArrayV2(yieldGroup?.excludedKeywords ?? [])}
                  fallback="--"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={styles.card_container_wrapper}>
        <div className={styles.card_container}>
          <Typography variant="subtitle-bold" color={carterColors['text-900']}>
            Key/Values & Cohort
          </Typography>
          <div className={styles.card_content}>
            <div className={`${styles.audience_sub_section} ${styles.margin_bottom}`}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                Key Values
              </Typography>
              {yieldGroup?.keyValues?.map(item => (
                <div key={item?.name} className={styles.audience_sub_section}>
                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                    {item?.name}
                  </Typography>
                  <Chips options={sortArrayV2(item?.values ?? [])} fallback="--" />
                </div>
              ))}
            </div>
            <div className={styles.audience_sub_section}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                Cohort
              </Typography>
              <Chips
                className={styles.chip_item}
                options={sortArrayV2(yieldGroup?.cohortMapping?.map(item => item?.name ?? '') ?? [])}
                fallback="--"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default YieldIdTargeting;
