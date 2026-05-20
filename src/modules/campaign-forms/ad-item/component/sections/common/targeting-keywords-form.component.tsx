import { carterColors, CarterMultiSelect, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import uniq from 'lodash/uniq';
import { AudienceTargetExcludeKeywordType, AudienceTargetIncludeKeywordType, Maybe } from 'types';
import Field from '@/components/field/field.component';
import { EXCLUDE_KEYWORD_OPTIONS, KEYWORD_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { toTitleCase } from '@/common/helpers';
import AutoTargetingLockTooltip from '@/modules/campaign-forms/creative/components/common/auto-targeting-lock-tooltip.component';
import TargetingFormHelperCard from '@/modules/campaign-forms/common/targeting-form-helper-card/targeting-form-helper-card.component';
import { AI_TOOLTIP_TITLE } from '@/common/constants';
import styles from '../../../styles/sections/common/targeting-keywords-form.module.scss';
import { useKeywordsForAdItem } from '../../../helper/ad-item-form-list.helper';
import { getKeywordsTargetingInfoContent } from '../../../helper/ad-item-form.helper';

interface ITargetingKeywordsForm {
  enableFetch?: boolean;
  isViewMode?: boolean;
  values: Partial<{
    keywordType: AudienceTargetIncludeKeywordType | null;
    keywords: Array<Maybe<string>> | null;
    excludeKeywordType: AudienceTargetExcludeKeywordType | null;
    excludedKeywords: Array<Maybe<string>> | null;
  }>;
  hideNegativeMatch?: boolean;
  generatedKeywords?: Array<Maybe<string>>;
  isAutoTargeting?: boolean;
  showInfoFor?: 'ad-item' | 'creative';
  handleChange: (field: 'keywordType' | 'keywords' | 'excludeKeywordType' | 'excludedKeywords', value: any) => void;
}

const TargetingKeywordsForm: React.FC<ITargetingKeywordsForm> = props => {
  const {
    enableFetch = true,
    values,
    isAutoTargeting,
    showInfoFor,
    isViewMode = false,
    hideNegativeMatch = false,
    generatedKeywords = [],
    handleChange,
  } = props;
  const { enableKeywordBroadMatch } = useConfigs();
  const [multiSelectKey, setMultiSelectKey] = useState<Record<'keywords' | 'excludedKeywords', number>>({
    keywords: 1,
    excludedKeywords: 1,
  });
  const [localList, setLocalList] = useState<Record<'keywords' | 'excludedKeywords', string[]>>({
    keywords: [],
    excludedKeywords: [],
  });
  const keywordTypeOptions = useMemo(() => {
    if (enableKeywordBroadMatch) {
      const options = [KEYWORD_OPTIONS.EXACT_MATCH, KEYWORD_OPTIONS.PHRASE_MATCH, KEYWORD_OPTIONS.BROAD_MATCH];
      return options;
    }
    return [KEYWORD_OPTIONS.EXACT_MATCH, KEYWORD_OPTIONS.BROAD_MATCH];
  }, [enableKeywordBroadMatch]);

  const negativeKeywordTypeOptions = useMemo(() => {
    if (enableKeywordBroadMatch) {
      return [EXCLUDE_KEYWORD_OPTIONS.EXACT_MATCH, EXCLUDE_KEYWORD_OPTIONS.PHRASE_MATCH];
    }
    return [{ label: 'Negative Match', value: 'Negative' }];
  }, [enableKeywordBroadMatch]);

  const keywordPlaceholder = `Search for keyword Targeting ${
    values.keywordType ? `(${toTitleCase(values.keywordType)})` : ''
  }`;

  const negativeKeywordPlaceholder = `Search for keyword Targeting ${
    values.excludeKeywordType ? `(${toTitleCase(values.excludeKeywordType)})` : ''
  }`;

  const {
    list: keywordsList,
    isLoading: isLoadingKeywords,
    handleSearch: handleKeywordSearch,
    handleScroll: handleKeywordScroll,
  } = useKeywordsForAdItem({ key: 'keyword', enableFetch });

  const {
    list: excludedKeywordList,
    isLoading: isLoadingExcludedKeywords,
    handleSearch: handleExcludedKeywordSearch,
    handleScroll: handleExcludedKeywordScroll,
  } = useKeywordsForAdItem({ key: 'negative-keyword', enableFetch });

  const handleSoloInsert = (e: any, type: 'keywords' | 'excludedKeywords') => {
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
          handleChange(type, originalList?.concat(uniqKeywords));
          setLocalList(prev => ({
            ...prev,
            [type]: prev[type].concat(uniqKeywords),
          }));
        }
      }
    }
  };

  const infoArr = getKeywordsTargetingInfoContent(showInfoFor);

  return (
    <div className={styles.container}>
      {infoArr?.length > 0 && <TargetingFormHelperCard content={infoArr} />}
      <div className={styles.content_container}>
        <div className={styles.section}>
          <Field label="Positive Keyword Match Type">
            <AutoTargetingLockTooltip showTooltip={isAutoTargeting}>
              <span>
                <CarterMultiSelect
                  key={`keywords-${multiSelectKey.keywords}`}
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
                      setMultiSelectKey(prev => ({ ...prev, keywords: prev.keywords + 1 }));
                      handleSoloInsert(e, 'keywords');
                    } else {
                      handleChange('keywords', selected);
                    }
                  }}
                  renderItem={item => <Typography trimLength={30}>{item}</Typography>}
                  maxLength={2048}
                  chipProps={{
                    containerProps: {
                      className: styles.chips_wrapper,
                    },
                    aiGenerated: (option: string | null) => generatedKeywords.includes(option),
                    aiTooltipTitle: AI_TOOLTIP_TITLE.KEYWORD,
                    getLabel: (item: string | null) => (
                      <Typography trimLength={30} color={carterColors['brand-600']}>
                        {item}
                      </Typography>
                    ),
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
            value={values.keywordType}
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
            onValueChange={value => handleChange('keywordType', value)}
          />
          {values.keywordType === AudienceTargetIncludeKeywordType.BroadMatch ? (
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
                    key={`excluded-keywords-${multiSelectKey.excludedKeywords}`}
                    freeSolo
                    disabled={isViewMode || isAutoTargeting}
                    hideInput={isViewMode}
                    loading={isLoadingExcludedKeywords}
                    placeholder={negativeKeywordPlaceholder}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    handleSearch={handleExcludedKeywordSearch}
                    handleScroll={handleExcludedKeywordScroll}
                    value={values.excludedKeywords ?? []}
                    options={[...localList.excludedKeywords, ...excludedKeywordList]}
                    onChange={(e, selected, reason) => {
                      if (reason === 'createOption') {
                        handleSoloInsert(e, 'excludedKeywords');
                        setMultiSelectKey(prev => ({
                          ...prev,
                          excludedKeywords: prev.excludedKeywords + 1,
                        }));
                      } else {
                        handleChange('excludedKeywords', selected);
                      }
                    }}
                    renderItem={item => <Typography trimLength={30}>{item}</Typography>}
                    maxLength={2048}
                    chipProps={{
                      containerProps: {
                        className: styles.chips_wrapper,
                      },
                      // aiGenerated: (option: string | null) => generatedKeywords.includes(option),
                      // aiTooltipTitle: AI_TOOLTIP_TITLE.KEYWORD,
                      // getLabel: (item: string | null) => (
                      //   <Typography trimLength={30} color={carterColors['brand-600']}>
                      //     {item}
                      //   </Typography>
                      // ),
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
              value={enableKeywordBroadMatch ? values.excludeKeywordType : 'Negative'}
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
              onValueChange={value => handleChange('excludeKeywordType', value)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default TargetingKeywordsForm;
