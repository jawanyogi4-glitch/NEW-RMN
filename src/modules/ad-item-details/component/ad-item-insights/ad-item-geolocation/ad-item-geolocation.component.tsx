import React, { useMemo } from 'react';
import useSWR from 'swr';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import AdItemService from '@/services/ad-item/ad-item.service';
import MapViewHelper from '@/common/helpers/map-view/map-view-helper';

const AdItemGeolocation = () => {
  const { adItem } = useAdItemDetailsView();

  const adItemService = useMemo(() => new AdItemService(), []);

  const { data: geolocationData } = useSWR({ key: 'ad-item-geo-location', id: adItem?.id }, payload =>
    payload.id ? adItemService.getAdItemGeolocationInsights({ id: Number(payload.id) }, { silent: true }) : undefined,
  );

  const insights = geolocationData?.adItemGeolocationInsights ?? [];

  return <MapViewHelper insights={insights} />;
};

export default AdItemGeolocation;
