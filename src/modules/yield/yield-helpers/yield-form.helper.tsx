import unionBy from 'lodash/unionBy';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  AdSlot,
  AdSlotFilters,
  AudienceTargetExcludeKeywordType,
  AudienceTargetIncludeKeywordType,
  Cohort,
  Currency,
  GetAdSlotsQueryVariables,
  PageCategory,
  StatusType,
  SupplySidePlatformsQueryVariables,
  YieldGroupInput,
  YieldGroupResource,
} from 'types';
import * as Yup from 'yup';
import { SelectList } from '@/types/common';
import YieldService from '@/services/yield/yield.service';
import PageCategoryService from '@/services/page-category/page-category.service';
import AudienceService from '@/services/audience/audience.service';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import {
  createDefaultKeyValue,
  generateRowId,
} from '@/modules/campaign-forms/ad-item/component/sections/common/targeting-keyvalues-form.component';
import { YieldFormInput } from './yield.interface';

export const useSSPListForYieldForm = () => {
  const yieldService = useMemo(() => new YieldService(), []);

  const [filters, setFilters] = useState<SupplySidePlatformsQueryVariables>({
    page: 1,
    pageSize: 20,
  });

  const [list, setList] = useState<Array<SelectList>>([]);

  const { data, isLoading, isValidating } = useSWR(
    { filters, setList },
    payload => yieldService.getAllSSPs(payload.filters, { silent: true }),
    {
      onSuccess: response => {
        const localList =
          response.content.map(item => ({
            label: item.sspName,
            value: item.id,
          })) ?? [];
        setList(prev => (filters.page === 1 ? localList : unionBy(prev, localList, 'value')));
      },
    },
  );

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      if (list.length < Number(data?.totalCount))
        setFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
    }
  };

  return {
    list,
    isLoading: isLoading || isValidating,
    totalCount: Number(data?.totalCount),
    handleScroll,
  };
};

export const useAdTagsForYieldGroup = (moreFilters?: AdSlotFilters) => {
  const adSlotService = useMemo(() => new AdSlotService(), []);

  const [filters, setFilters] = useState<GetAdSlotsQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {
      status: true,
    },
    sort: '+name',
  });

  const [list, setList] = useState<Array<AdSlot>>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'ad-tag-list-hook', filters, moreFilters, setList },
    payload =>
      adSlotService.getAllAdSlots(
        {
          ...payload.filters,
          filters: {
            ...payload.filters.filters,
            ...payload.moreFilters,
          },
        },
        { silent: true },
      ),
    {
      onSuccess: response => {
        const localList = (response.data?.adSlots.content as Array<AdSlot>) ?? [];
        setList(prev => (filters.page === 1 ? localList : unionBy(prev, localList, 'id')));
      },
    },
  );

  const handleSearch = (name?: string) => {
    if (!isLoading && !isValidating) {
      setFilters(prev => ({
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          name,
        },
      }));
    }
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating) {
      if (list.length < Number(data?.data.adSlots?.totalCount))
        setFilters(prev => ({
          ...prev,
          page: Number(prev.page) + 1,
        }));
    }
  };

  const resetPage = () => {
    setFilters(prev => ({
      ...prev,
      page: 1,
    }));
  };

  return {
    list,
    isLoading: isLoading || isValidating,
    totalCount: Number(data?.data?.adSlots?.totalCount),
    handleScroll,
    handleSearch,
    resetPage,
  };
};

export const getYieldInputInitialValue = async (
  values?: Omit<YieldGroupResource, 'accountId'>,
  config: Partial<{ isAdvertiser: boolean }> = {},
): Promise<YieldFormInput> => {
  const { isAdvertiser } = config;
  let pageCategories: Array<PageCategory> = [];
  let cohortList: Array<Cohort> = [];
  if (values?.pageCategoryMapping?.length) {
    const categoryResponse = await new PageCategoryService().getPageCategories({
      page: 1,
      pageSize: values?.pageCategoryMapping?.length,
      filters: {
        sourceIds: values.pageCategoryMapping.map(item => item?.id ?? ''),
      },
    });
    pageCategories = (categoryResponse.data?.pageCategories.content as Array<PageCategory>) ?? [];
  }

  if (values?.cohortMapping?.length) {
    const cohortResponse = await new AudienceService().getMultipleCohortById(
      values.cohortMapping.map(item => ({ id: `${item?.id}` })),
    );
    cohortList = (cohortResponse.map(item => item.data?.cohortById) as Array<Cohort>) ?? [];
  }

  return {
    name: values?.name ?? '',
    dealType: values?.dealType ?? '',
    adType: values?.adType ?? '',
    adTagIds: values?.linkedAdSlots ?? [],
    linkedSSPIds:
      values?.linkedSSPs.map(item => ({
        label: item.type,
        value: `${item.id}`,
      })) ?? [],
    iframeBusterLinks: values?.iframeBusterLinks?.join(',') ?? '',
    priority: values?.priority ?? '',
    pmpDealId: values?.pmpDealId ?? '',
    pdDealId: values?.pdDealId ?? '',
    // budget section
    bidType: values?.bidType ?? '',
    floorPrice: `${values?.floorPrice ?? ''}`,
    floorPriceCurrency: Currency.Usd,
    // targeting section
    pageCategories,
    keywords: values?.keywords ?? [],
    excludedKeywords: values?.excludedKeywords ?? [],
    keywordType:
      (values?.keywordType as AudienceTargetIncludeKeywordType) ??
      (isAdvertiser ? AudienceTargetIncludeKeywordType.PhraseMatch : AudienceTargetIncludeKeywordType.BroadMatch),
    excludeKeywordType: (values?.excludedKeywordType as AudienceTargetExcludeKeywordType) ?? null,
    cohortList,
    keyValues: (values?.keyValues as Array<any>)?.map((item: any) => ({
      ...item,
      _rowId: item._rowId ?? generateRowId(),
    })) ?? [createDefaultKeyValue()],
    status: values?.status ?? StatusType.Active,
  };
};

export const createYieldGroupInput = (
  values: YieldFormInput,
  configs: { enableKeywordBroadMatch?: boolean } = {},
): YieldGroupInput => {
  const { enableKeywordBroadMatch } = configs;
  return {
    name: values.name,
    dealType: values.dealType,
    adType: values.adType,
    adTagIds: values.adTagIds.map(item => item.id),
    linkedSSPIds: values.linkedSSPIds.map(item => item.value),
    iframeBusterLinks: values.iframeBusterLinks?.length ? values.iframeBusterLinks?.split(',') : [],
    priority: Number(values.priority),
    ...(!!values.pmpDealId && {
      pmpDealId: values.pmpDealId,
    }),
    ...(!!values.pdDealId && {
      pdDealId: values.pdDealId,
    }),

    // budget section
    bidType: values.bidType,
    floorPrice: parseFloat(values.floorPrice),
    floorPriceCurrency: values.floorPriceCurrency,

    // targeting section
    ...(values.pageCategories?.length && {
      pageCategories: values.pageCategories.map(item => item.sourceId),
    }),
    keywordType: values.keywordType,
    ...(values.keywords?.length && {
      keywords: values.keywords,
    }),
    excludedKeywordType: values.excludeKeywordType,
    ...(!enableKeywordBroadMatch && { excludedKeywordType: null }),
    ...(values.excludedKeywords?.length && {
      excludedKeywords: values.excludedKeywords,
    }),
    ...(values.keyValues?.some(item => item.name) && {
      keyValues: values.keyValues
        .filter(item => item.name)
        .map(item => ({
          name: item.name,
          targetingKey: item.targetingKey,
          type: item.type,
          values: item.values as string[],
        })),
    }),
    ...(values.cohortList?.length && {
      cohortList: values.cohortList.map(item => Number(item.id)),
    }),
    status: values.status,
  };
};

export const validationSchemaSSP = Yup.object().shape({
  dealType: Yup.string().required('Required'),
  sspAssignedPublisherId: Yup.string().required('Required'),
  siteFields: Yup.array().of(
    Yup.object().shape({
      siteAddress: Yup.string().required('Required'),
      sspAssignedSiteId: Yup.string().required('Required'),
    }),
  ),
  auctionType: Yup.string().required('Required'),
  timeout: Yup.string().required('Required'),
  biddingType: Yup.string().required('Required'),
  brandAccess: Yup.string().required('Required'),
  language: Yup.string().required('Required'),
});
