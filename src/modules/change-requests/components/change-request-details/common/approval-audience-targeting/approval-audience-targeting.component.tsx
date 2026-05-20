import { carterColors, Chips, Typography } from 'shyftlabs-dsl';
import { AdItemKeyValues, Maybe, TargetingSourceType } from 'types';
import { convertToTitleCase, sortArrayV2 } from '@/common/helpers';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { AI_TOOLTIP_TITLE, BOOLEAN_ENUM } from '@/common/constants';
import { getChipsStyleForDynamicChanges } from '@/modules/change-requests/helpers/change-request.helper';
import styles from './approval-audience-targeting.module.scss';

interface IApprovalAudienceTargeting {
  pageCategories: {
    broadCategories: Array<{
      id: string;
      name: string;
      removed?: boolean;
      added?: boolean;
      targetingSourceType?: TargetingSourceType;
    }>;
    exactCategories: Array<{
      id: string;
      name: string;
      removed?: boolean;
      added?: boolean;
      targetingSourceType?: TargetingSourceType;
    }>;
    autoUpdate?: Maybe<boolean>;
    prevAutoUpdate?: Maybe<boolean>;
  };
  keywords: {
    autoUpdate?: Maybe<boolean>;
    prevAutoUpdate?: Maybe<boolean>;
    includedKeywords?: Array<{
      label: string;
      removed?: boolean;
      added?: boolean;
      targetingSourceType?: TargetingSourceType;
    }>;
    keywordType?: Maybe<string>;
    updatedKeywordType?: Maybe<string>;
    excludeKeywordType?: Maybe<string>;
    updatedExcludeKeywordType?: Maybe<string>;
    excludedKeywords?: Array<{
      label: string;
      removed?: boolean;
      added?: boolean;
      targetingSourceType?: TargetingSourceType;
    }>;
  };
  demographics?: {
    list?: Array<Record<'city' | 'state' | 'country', string> & { removed?: boolean }>;
    showDemographics?: boolean;
  };
  keyValues?: {
    list: Array<
      Omit<AdItemKeyValues, 'values'> & {
        removed?: boolean;
        values?: Array<{ label?: Maybe<string>; removed?: boolean }>;
      }
    >;
    showKeyValues?: boolean;
  };
  cohortMapping?: Array<{ id: number; name: string; removed?: boolean }>;
}

const ApprovalAudienceTargeting: React.FC<IApprovalAudienceTargeting> = props => {
  const {
    pageCategories = {
      broadCategories: [],
      exactCategories: [],
    },
    keywords = {
      includedKeywords: [],
      excludedKeywords: [],
    },
    demographics = {
      list: [],
      showDemographics: false,
    },
    cohortMapping = [],
    keyValues = {
      list: [],
      showKeyValues: false,
    },
  } = props;

  const { enableKeywordBroadMatch } = useConfigs();

  const { broadCategories = [], exactCategories = [] } = pageCategories;

  const {
    includedKeywords = [],
    keywordType,
    updatedKeywordType,
    excludeKeywordType,
    updatedExcludeKeywordType,
    excludedKeywords = [],
  } = keywords;

  const hasNewKeywordType = updatedKeywordType !== undefined && updatedKeywordType !== keywordType;
  const hasNewExcludeKeywordType =
    updatedExcludeKeywordType !== undefined && updatedExcludeKeywordType !== excludeKeywordType;

  const { list: demographicList = [], showDemographics } = demographics;
  const { list: keyValuesList = [], showKeyValues } = keyValues;

  return (
    <div className={styles.container}>
      <div className={styles.audience_item}>
        <Typography variant="caption-medium" color={carterColors['text-600']}>
          Page Category
        </Typography>
        <div className={styles.audience_sub_item}>
          <div className={styles.audience_sub_sub_item}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Exact Matching
            </Typography>
            <Chips
              fallback="--"
              options={sortArrayV2(exactCategories, 'name')}
              getStyle={getChipsStyleForDynamicChanges}
              getLabel={item => `${item.id} - ${item.name}`}
              aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
              strikethrough={item => !!item.removed}
              aiTooltipTitle={AI_TOOLTIP_TITLE.PAGE_CATEGORY}
            />
          </div>
          <div className={styles.audience_sub_sub_item}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Broad Matching
            </Typography>
            <Chips
              fallback="--"
              options={sortArrayV2(broadCategories, 'name')}
              getStyle={getChipsStyleForDynamicChanges}
              getLabel={item => `${item.id} - ${item.name}`}
              aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
              strikethrough={item => !!item.removed}
              aiTooltipTitle={AI_TOOLTIP_TITLE.PAGE_CATEGORY}
            />
          </div>
          <div className={styles.audience_sub_sub_item}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Auto Update ?
            </Typography>
            <div className={styles.auto_update_value}>
              {pageCategories.prevAutoUpdate !== pageCategories.autoUpdate &&
                pageCategories.autoUpdate !== undefined && (
                  <Typography variant="body-regular" color={carterColors['text-600']}>
                    {pageCategories.autoUpdate ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                  </Typography>
                )}
              <Typography variant="body-regular" color={carterColors['text-600']}>
                {pageCategories.prevAutoUpdate ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              </Typography>
            </div>
          </div>
        </div>
      </div>

      {showDemographics && (
        <div className={styles.audience_item}>
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            Demographics
          </Typography>
          <div className={styles.audience_sub_item}>
            {Number(demographicList?.length) > 0 ? (
              <Chips
                options={sortArrayV2(demographicList, 'city')}
                getStyle={getChipsStyleForDynamicChanges}
                getLabel={item => `${item?.city}, ${item?.state}, ${item?.country}`}
              />
            ) : (
              '--'
            )}
          </div>
        </div>
      )}

      <div className={styles.audience_item}>
        <Typography variant="caption-medium" color={carterColors['text-600']}>
          Keywords
        </Typography>
        <div className={styles.audience_sub_item}>
          <div className={styles.audience_sub_sub_item}>
            <div className={styles.label}>
              {hasNewKeywordType && (
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {updatedKeywordType ? convertToTitleCase(updatedKeywordType) : 'Not Selected'} (Positive Match)
                </Typography>
              )}
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                {keywordType ? convertToTitleCase(keywordType) : 'Not Selected'}{' '}
                {!hasNewKeywordType ? '(Positive Match)' : ''}
              </Typography>
            </div>
            <Chips
              fallback="--"
              options={sortArrayV2(includedKeywords, 'label')}
              getStyle={getChipsStyleForDynamicChanges}
              getLabel={item => item.label}
              aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
              strikethrough={item => !!item.removed}
              aiTooltipTitle={AI_TOOLTIP_TITLE.KEYWORD}
            />
          </div>

          <div className={styles.audience_sub_sub_item}>
            <div className={styles.label}>
              {hasNewExcludeKeywordType && (
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {updatedExcludeKeywordType
                    ? convertToTitleCase(updatedExcludeKeywordType)
                    : 'Not Selected'}{' '}
                  (Negative Match)
                </Typography>
              )}
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                {enableKeywordBroadMatch
                  ? excludeKeywordType
                    ? `${convertToTitleCase(excludeKeywordType)} ${!hasNewExcludeKeywordType ? '(Negative Match)' : ''}`
                    : `Not Selected ${!hasNewExcludeKeywordType ? '(Negative Match)' : ''}`
                  : ''}
              </Typography>
            </div>
            <Chips
              fallback="--"
              options={sortArrayV2(excludedKeywords, 'label')}
              getStyle={getChipsStyleForDynamicChanges}
              getLabel={item => item.label}
              aiGenerated={item => item.targetingSourceType === TargetingSourceType.Auto}
              strikethrough={item => !!item.removed}
              aiTooltipTitle={AI_TOOLTIP_TITLE.KEYWORD}
            />
          </div>

          <div className={styles.audience_sub_sub_item}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              Auto Update ?
            </Typography>
            <div className={styles.auto_update_value}>
              {keywords.prevAutoUpdate !== keywords.autoUpdate && keywords.autoUpdate !== undefined && (
                <Typography variant="body-regular" color={carterColors['text-600']}>
                  {keywords.autoUpdate ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                </Typography>
              )}
              <Typography variant="body-regular" color={carterColors['text-600']}>
                {keywords.prevAutoUpdate ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              </Typography>
            </div>
          </div>
        </div>
      </div>

      {showKeyValues && (
        <div className={styles.audience_item}>
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            Key/values & Cohort
          </Typography>
          <div className={styles.audience_sub_item}>
            <div className={styles.sub_item}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                Key/Values Targeting
              </Typography>
              <div className={styles.audience_sub_item}>
                {Number(keyValuesList?.length) > 0
                  ? sortArrayV2(keyValuesList, 'name')?.map((item, index) => (
                      <div key={index} className={styles.audience_sub_sub_item} data-removed={item.removed}>
                        <Typography>{item?.name}</Typography>
                        {Number(item?.values?.length) > 0 ? (
                          <Chips
                            options={sortArrayV2(item?.values ?? [], 'label')}
                            getStyle={getChipsStyleForDynamicChanges}
                            getLabel={valueItem => valueItem.label ?? ''}
                          />
                        ) : (
                          '--'
                        )}
                      </div>
                    ))
                  : '--'}
              </div>
            </div>
            <div className={styles.audience_sub_sub_item}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                Audience cohort
              </Typography>
              {Number(cohortMapping?.length) > 0 ? (
                <Chips
                  options={sortArrayV2(cohortMapping, 'name')}
                  getStyle={getChipsStyleForDynamicChanges}
                  getLabel={item => `${item.id} - ${item.name}`}
                />
              ) : (
                '--'
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApprovalAudienceTargeting;
