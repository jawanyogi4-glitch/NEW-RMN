import { useContext, useMemo } from 'react';
import { toTitleCase } from '@/common/utils';
import { DSPChannelsCatalogContext } from '@/contexts/dsp-channels-catalog/dsp-channels-catalog.provider';

function useDSPChannelsCatalog() {
  return useContext(DSPChannelsCatalogContext).channels;
}

export function useDSPChannelTitle(filteringDSPChannelCode: string | undefined): string | undefined {
  const content = useDSPChannelsCatalog();
  return useMemo(() => {
    if (!filteringDSPChannelCode || !content) return undefined;
    return content.find(ch => ch?.code === filteringDSPChannelCode)?.name ?? undefined;
  }, [filteringDSPChannelCode, content]);
}

export function useDSPChannelTitleResolver(): (code: string) => string {
  const content = useDSPChannelsCatalog();
  return useMemo(() => {
    const map = new Map(content?.filter(Boolean).map(ch => [ch!.code, ch!.name]) ?? []);
    return (code: string) => map.get(code) ?? toTitleCase(code.replace(/_/g, ' '));
  }, [content]);
}
