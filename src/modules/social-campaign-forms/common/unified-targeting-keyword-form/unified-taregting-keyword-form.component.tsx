import { carterColors, CarterMultiSelect, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import uniq from 'lodash/uniq';
import { AudienceTargetExcludeKeywordType, AudienceTargetIncludeKeywordType, Maybe } from 'types';
import Field from '@/components/field/field.component';
import { EXCLUDE_KEYWORD_OPTIONS, KEYWORD_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useUser from '@/contexts/user-data/user-data.hook';
import { toTitleCase } from '@/common/helpers';
import AutoTargetingLockTooltip from '@/modules/campaign-forms/creative/components/common/auto-targeting-lock-tooltip.component';
import { useKeywordsForAdItem } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-list.helper';
import styles from './unified-targeting-keywords-form.module.scss';

interface ITargetingKeywordsForm {
  isViewMode?: boolean;
  values: Partial<{
    keywords: Array<Maybe<string>> | null;
    matchType: AudienceTargetIncludeKeywordType | null;
    negativeKeywords: Array<Maybe<string>> | null;
    negativeMatchType: AudienceTargetExcludeKeywordType | null;
  }>;
  hideNegativeMatch?: boolean;
  generatedKeywords?: Array<Maybe<string>>;
  isAutoTargeting?: boolean;
  handleChange: (
    field: 'context.matchType' | 'context.keywords' | 'context.negativeKeywords' | 'context.negativeMatchType',
    value: any,
  ) => void;
}

const UnifiedTargetingKeywordsForm: React.FC<ITargetingKeywordsForm> = props => {
  const {
    values,
    isAutoTargeting,
    isViewMode = false,
    hideNegativeMatch = false,
    generatedKeywords = [],
    handleChange,
  } = props;
  const { isPublisher } = useUser();
  const { enableKeywordBroadMatch } = useConfigs();
  const [localList, setLocalList] = useState<Record<'keywords' | 'negativeKeywords', string[]>>({
    keywords: [],
    negativeKeywords: [],
  });

  const keywordTypeOptions = useMemo(() => {
    if (enableKeywordBroadMatch) {
      const options = [
        KEYWORD_OPTIONS.EXACT_MATCH,
        KEYWORD_OPTIONS.PHRASE_MATCH,
        { ...KEYWORD_OPTIONS.BROAD_MATCH, additionalProps: { disabled: !isPublisher } },
      ];
      return options;
    }
    return [KEYWORD_OPTIONS.EXACT_MATCH, KEYWORD_OPTIONS.BROAD_MATCH];
  }, [isPublisher, enableKeywordBroadMatch]);

  const negativeKeywordTypeOptions = useMemo(() => {
    if (enableKeywordBroadMatch) {
      return [EXCLUDE_KEYWORD_OPTIONS.EXACT_MATCH, EXCLUDE_KEYWORD_OPTIONS.PHRASE_MATCH];
    }
    return [{ label: 'Negative Match', value: 'Negative' }];
  }, [enableKeywordBroadMatch]);

  const keywordPlaceholder = `Search for keyword Targeting ${
    values.matchType ? `(${toTitleCase(values.matchType)})` : ''
  }`;

  const negativeKeywordPlaceholder = `Search for keyword Targeting ${
    values.negativeMatchType ? `(${toTitleCase(values.negativeMatchType)})` : ''
  }`;

  const {
    list: keywordsList,
    isLoading: isLoadingKeywords,
    handleSearch: handleKeywordSearch,
    handleScroll: handleKeywordScroll,
  } = useKeywordsForAdItem({ key: 'keyword' });

  const {
    list: excludedKeywordList,
    isLoading: isLoadingExcludedKeywords,
    handleSearch: handleExcludedKeywordSearch,
    handleScroll: handleExcludedKeywordScroll,
  } = useKeywordsForAdItem({ key: 'negative-keyword' });

  const handleSoloInsert = (e: any, type: 'keywords' | 'negativeKeywords') => {
    let keyword: string[] = [];
    if (['Enter', 'NumpadEnter'].includes(e.key) && e.target.value) {
      e.preventDefault();
      if (e.target.value.includes(',')) {
        keyword = e.target.value
          .split(',')
          .map((word: string) => word.trim())
          .filter(Boolean);
      } else {
        keyword = e.target.value.trim().length ? [e.target.value.trim()] : [];
      }
      if (keyword.length > 0) {
        const originalList = values[type] ?? [];
        const uniqKeywords = uniq(keyword).filter(item => !originalList.includes(item));
        if (uniqKeywords.length) {
          const contextField = type === 'keywords' ? 'context.keywords' : 'context.negativeKeywords';
          handleChange(contextField, originalList?.concat(uniqKeywords));
          e.target.value = '';

          setLocalList(prev => ({
            ...prev,
            [type]: prev[type].concat(uniqKeywords),
          }));
        }
      }
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.content_container}>
        <div className={styles.section}>
          <Field label="Positive Keyword Match Type">
            <AutoTargetingLockTooltip showTooltip={isAutoTargeting}>
              <span>
                <CarterMultiSelect
                  freeSolo
                  disabled={isViewMode || isAutoTargeting}
                  hideInput={isViewMode}
                  loading={isLoadingKeywords}
                  placeholder={keywordPlaceholder}
                  handleSearch={handleKeywordSearch}
                  handleScroll={handleKeywordScroll}
                  isOptionEqualToValue={(opt, val) => opt === val}
                  value={values.keywords ?? []}
                  options={[...localList.keywords, ...keywordsList]}
                  onChange={(e, selected, reason) => {
                    if (reason === 'createOption') {
                      handleSoloInsert(e, 'keywords');
                    } else {
                      handleChange('context.keywords', selected);
                    }
                  }}
                  renderItem={item => (
                    <Typography
                      trimLength={30}
                      {...(generatedKeywords.includes(item) && { color: carterColors['indigo-700'] })}
                    >
                      {item}
                    </Typography>
                  )}
                  chipProps={{
                    containerProps: {
                      className: styles.chips_wrapper,
                    },
                    getChipStyle: item =>
                      generatedKeywords.includes(item)
                        ? {
                            color: carterColors['indigo-700'],
                            backgroundColor: carterColors['purple-100'],
                          }
                        : {},
                  }}
                  inputProps={{
                    helperText: !keywordsList.length ? 'Press Enter to Insert this keyword' : '',
                  }}
                />
              </span>
            </AutoTargetingLockTooltip>
          </Field>
          <CarterRadioGroup
            options={keywordTypeOptions}
            value={values.matchType}
            radioFirst
            disabled={isViewMode || isAutoTargeting}
            className={styles.radio_group}
            renderOption={(item: any) => {
              return (
                <AutoTargetingLockTooltip showTooltip={isAutoTargeting}>
                  <div className={styles.radio_item}>
                    <Typography variant="body-large-medium">{item?.label}</Typography>
                    <Typography color={carterColors['text-600']}>{item?.infoText}</Typography>
                  </div>
                </AutoTargetingLockTooltip>
              );
            }}
            onValueChange={value => handleChange('context.matchType', value)}
          />
          {values.matchType === AudienceTargetIncludeKeywordType.BroadMatch ? (
            <Typography verticalPadding="12px" color={carterColors['text-400']} variant="caption-regular">
              Changes made in this section may take a few minutes to take effect.
            </Typography>
          ) : null}
        </div>
        {!hideNegativeMatch && (
          <div className={styles.section}>
            <Field label="Negative Keyword Match Type">
              <AutoTargetingLockTooltip showTooltip={isAutoTargeting}>
                <span>
                  <CarterMultiSelect
                    freeSolo
                    disabled={isViewMode || isAutoTargeting}
                    hideInput={isViewMode}
                    loading={isLoadingExcludedKeywords}
                    placeholder={negativeKeywordPlaceholder}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    handleSearch={handleExcludedKeywordSearch}
                    handleScroll={handleExcludedKeywordScroll}
                    value={values?.negativeKeywords ?? []}
                    options={[...localList.negativeKeywords, ...excludedKeywordList]}
                    onChange={(e, selected, reason) => {
                      if (reason === 'createOption') {
                        handleSoloInsert(e, 'negativeKeywords');
                      } else {
                        handleChange('context.negativeKeywords', selected);
                      }
                    }}
                    renderItem={item => <Typography trimLength={30}>{item}</Typography>}
                    chipProps={{
                      containerProps: {
                        className: styles.chips_wrapper,
                      },
                    }}
                    inputProps={{
                      helperText: !excludedKeywordList.length ? 'Press Enter to Insert this keyword' : '',
                    }}
                  />
                </span>
              </AutoTargetingLockTooltip>
            </Field>
            <CarterRadioGroup
              options={negativeKeywordTypeOptions}
              value={enableKeywordBroadMatch ? values.negativeMatchType : 'Negative'}
              radioFirst
              disabled={isViewMode || isAutoTargeting || !enableKeywordBroadMatch}
              className={styles.radio_group}
              renderOption={(item: any) => {
                return (
                  <AutoTargetingLockTooltip showTooltip={isAutoTargeting}>
                    <div className={styles.radio_item}>
                      <Typography variant="body-large-medium">{item?.label}</Typography>
                      <Typography color={carterColors['text-600']}>{item?.infoText}</Typography>
                    </div>
                  </AutoTargetingLockTooltip>
                );
              }}
              onValueChange={value => handleChange('context.negativeMatchType', value)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default UnifiedTargetingKeywordsForm;
