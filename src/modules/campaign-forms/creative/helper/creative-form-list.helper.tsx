import { useMemo, useState } from 'react';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { Template, TemplateFilters, TemplatesQueryVariables, VariableFilters } from 'types';
import TemplateService from '@/services/template/template.service';
import { SelectOption } from '@/types/common';
import VariableService from '@/services/variables/variables.service';

export const useTemplateForCreativeForm = (filters: TemplateFilters) => {
  const [templateFilters, setTemplateFilters] = useState<TemplatesQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      ...filters,
    },
  });

  const [templateList, setTemplateList] = useState<Array<SelectOption<Template> & { label: string; value: string }>>(
    [],
  );

  const templateService = useMemo(() => new TemplateService(), []);

  const { data, isLoading, isValidating } = useSWR(
    { queryFilters: templateFilters, filters, setTemplateList },
    payload =>
      templateService.getTemplates(
        {
          ...payload.queryFilters,
          filters: {
            ...payload.queryFilters.filters,
            ...payload.filters,
          },
        },
        { silent: true },
      ),
    {
      onSuccess: res => {
        const localList =
          res?.content?.map(item => ({
            label: `${item?.name} - ${item?.platformName}`,
            value: item?.id as string,
            item,
          })) ?? [];
        setTemplateList(prev => (templateFilters.page === 1 ? localList : unionBy(prev, localList, 'value')));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setTemplateFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    const hasNextPage = Number(data?.totalCount) > templateList.length;
    if (hasNextPage) {
      setTemplateFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    templateList,
    isLoading,
    isValidating,
    handleSearch,
    handleScroll,
    hasMore: Number(data?.totalCount) > templateList.length,
  };
};

export const useVariablesForCreativeForm = (filters: VariableFilters) => {
  const variableService = useMemo(() => new VariableService(), []);

  const { data, isLoading, isValidating } = useSWR({ key: 'variable-list', filters }, payload =>
    payload.filters.templateId
      ? variableService.getVariables(
          {
            page: 1,
            pageSize: 20,
            filters: payload.filters,
          },
          { silent: true },
        )
      : undefined,
  );

  return { isLoading: isLoading || isValidating, variables: data?.variables.content ?? [] };
};
