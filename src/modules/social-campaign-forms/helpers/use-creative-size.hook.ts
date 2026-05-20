import { useMemo } from 'react';
import useSWR from 'swr';
import { AdItemType, ChannelCode } from 'types';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';

const FALLBACK_CREATIVE_SIZES = [
  { label: '1:1 (Square)', value: '1:1' },
  { label: '4:5 (Portrait)', value: '4:5' },
  { label: '9:16 (Vertical)', value: '9:16' },
  { label: '16:9 (Landscape)', value: '16:9' },
] as const;

export const useCreativeSizes = (
  adType: string | undefined,
  dspCodes?: ChannelCode[],
): { label: string; value: string }[] => {
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);

  const { data: creativeSizes } = useSWR(adType && adType !== AdItemType.Display ? `creative-sizes-${adType}` : null, () =>
    creativeService.getUnifiedCreativeSizes(
      {
        pageSize: 100,
        page: 1,
        filters: {
          adTypes: adType ? [adType] : [],
          dspCodes: dspCodes || [],
        },
      },
      { silent: true },
    ),
  );

  return useMemo(() => {
    const sizes = creativeSizes?.content;

    if (sizes && Array.isArray(sizes) && sizes.length > 0) {
      const mappedSizes = sizes.map(size => ({
        label: size?.description || '',
        value: size?.aspectRatio || '',
      }));
      return mappedSizes;
    } else {
      return [...FALLBACK_CREATIVE_SIZES];
    }
  }, [creativeSizes, adType]);
};
