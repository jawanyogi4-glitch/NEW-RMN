import { useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import type { OffsiteTemplateFilters } from 'types';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';

const offsiteService = new OffsiteNativeCreativeService();

export type OffsiteTemplateListItem = {
  id: string;
  templateName: string;
  accountId?: string;
  createdAt?: string;
  enabled?: boolean | null;
  channels?: Array<{ id: string; code: string; name: string; logoUrl: string; seatIds?: string[] | null } | null> | null;
};

export interface UseOffsiteNativeTemplatesOptions {
  enabled?: boolean;
  pageSize?: number;
  filters: OffsiteTemplateFilters;
}

/**
 * Paginated offsite template list + detail fetch by id (for unified native creative upload).
 */
export function useOffsiteNativeTemplates(options: UseOffsiteNativeTemplatesOptions) {
  const { enabled = true, pageSize = 100, filters } = options;
  const filtersKey = JSON.stringify(filters);

  const [page, setPage] = useState(1);
  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (filtersKey !== prevFiltersKey) {
    setPage(1);
    setPrevFiltersKey(filtersKey);
  }

  const {
    data: templatesResponse,
    isLoading: isLoadingTemplates,
    isValidating: isValidatingTemplates,
    mutate: refetchTemplates,
  } = useSWR(
    enabled ? ['offsite-native-templates', page, pageSize, filtersKey] : null,
    async () => {
      const response = await offsiteService.getOffsiteTemplates({
        page,
        pageSize,
        filters,
      });
      return response;
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 0,
    },
  );

  const templates = useMemo((): OffsiteTemplateListItem[] => {
    const raw = templatesResponse?.content ?? [];
    return raw.filter(t => t != null) as OffsiteTemplateListItem[];
  }, [templatesResponse]);

  const totalCount = templatesResponse?.totalCount ?? 0;
  const hasMore = templates.length < totalCount;

  const loadMore = useCallback(() => {
    if (hasMore && !isValidatingTemplates) {
      setPage(p => p + 1);
    }
  }, [hasMore, isValidatingTemplates]);

  return {
    templates,
    totalCount,
    hasMore,
    page,
    loadMore,
    isLoadingTemplates: isLoadingTemplates || isValidatingTemplates,
    refetchTemplates,
  };
}

export function useOffsiteTemplateById(templateId: string | undefined, enabled = true) {
  const { data, isLoading, isValidating } = useSWR(
    enabled && templateId ? ['offsite-template-by-id', templateId] : null,
    async () => {
      const res = await offsiteService.getTemplateById({ id: templateId as string });
      return res ?? null;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 0,
    },
  );

  return {
    selectedTemplate: data,
    isLoadingTemplate: isLoading || isValidating,
  };
}
