import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useMemo, useState } from 'react';
import { Maybe, StatusType, UnifiedCreative, WarningType } from 'types';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Skeleton } from '@/lib/material-ui';
import { CloseIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import { AdItemWarnings, DATE_FORMAT } from '@/common/constants';
import FieldItem from '@/components/field-item/field-item.component';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { useCampaignNavHelper } from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import SocialCreativeCarousel from '@/modules/social-campaign-forms/creative/components/social-creative-carousel.component';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { getImagesByAdType } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import styles from '../styles/social-creative-details-drawer.module.scss';

interface IOffsiteCreativeDetailsDrawer {
  creativeId: string;
  adItemId?: string;
  handleCloseDrawer?: () => void;
}

const SocialCreativeDetailsDrawer: React.FC<IOffsiteCreativeDetailsDrawer> = props => {
  const { creativeId, adItemId = '', handleCloseDrawer } = props;
  const { handleSocialCreativeEdit } = useCampaignNavHelper();
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);
  const socialAdItemService = useMemo(() => new UnifiedAdItemService(), []);
  const [creativeWarnings, setCreativeWarnings] = useState<Maybe<WarningType>[]>([]);

  const router = useRouter();
  const { data: adItemData } = useSWR(
    { key: 'social-ad-item-details', creativeId, adAccountId: router?.query?.adAccountId as string },
    payload => (payload.creativeId ? socialAdItemService.getAdItemById({ id: adItemId }, { silent: true }) : undefined),
  );

  const {
    data: unifiedCreative,
    isLoading,
    isValidating,
  } = useSWR(
    {
      key: 'social-creative-details-for-social-creative-details-drawer',
      creativeId,
      adAccountId: router?.query?.adAccountId as string,
    },
    payload =>
      payload.creativeId ? creativeService.getUnifiedCreativeById({ id: creativeId }, { silent: true }) : undefined,
  );

  const creative =
    (unifiedCreative as UnifiedCreative & {
      startDate: string;
      endDate: string;
    }) ?? {};

  const previewImages = useMemo(() => {
    return getImagesByAdType(creative?.type as string, creative as UnifiedCreativeFormInput);
  }, [creative]);

  const creativeInfo = useMemo(() => {
    if (!creative) {
      return [];
    }
    const creativeData = [
      {
        label: 'ID',
        value: creative.id,
      },
      {
        label: 'Name',
        value: creative.name,
      },
      {
        label: 'Type',
        value: creative.type,
      },
      {
        label: 'Call To Action',
        value: creative.callToAction,
      },
      {
        label: 'Start Date',
        value: (
          <DateTime
            date={adItemData?.data?.getUnifiedAdItem?.startDate || ''}
            hideTime
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
          />
        ),
      },
      {
        label: 'End Date',
        value: (
          <DateTime
            date={adItemData?.data?.getUnifiedAdItem?.endDate || ''}
            roundOff
            hideTime
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
          />
        ),
      },
    ];
    let { destinationUrl } = creative;
    if (destinationUrl && !destinationUrl.startsWith('https://') && !destinationUrl.startsWith('http://')) {
      destinationUrl = `https://${destinationUrl}`;
    }
    creativeData.push({
      label: 'Destination URL',
      value: destinationUrl ? (
        <Link href={destinationUrl} target="_blank">
          <Typography trimLength={50} color={carterColors['links-blue']}>
            {destinationUrl}
          </Typography>
        </Link>
      ) : (
        'N/A'
      ),
    } as any);
    return creativeData;
  }, [creative]);

  const isEditAllowed = ![StatusType.Inactive, StatusType.Completed].includes(creative.status as StatusType);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <PageHeader title="Creative Preview" ActionComponent={() => <CloseIcon onClick={handleCloseDrawer} />} />
      </div>
      <div className={styles.body_container}>
        <SocialCreativeCarousel
          images={previewImages}
          selectedPlacements={
            adItemData?.data?.getUnifiedAdItem?.inventory?.placements?.map((item: any) => item.name) || []
          }
          format={creative?.type === 'VIDEO' ? 'VIDEO' : 'IMAGE'}
          adType={creative?.type || undefined}
          selectedCreativeSizes={creative?.size || []}
        />
        {isLoading || isValidating ? (
          <Skeleton height={200} variant="rectangular" />
        ) : (
          <>
            <div className={styles.card_layout}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                General Information
              </Typography>
              <div className={styles.grid_layout}>
                {creativeInfo.map(item => (
                  <FieldItem key={item.label} label={item.label} value={item.value} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
      {creativeWarnings.length > 0 && (
        <div className={styles.warnings_container}>
          {creativeWarnings.map(item => (
            <WarningBar
              label={item ? AdItemWarnings[item as WarningType] : ''}
              key={item}
              onCloseClick={() => setCreativeWarnings(prev => prev.filter(prevItem => prevItem !== item))}
            />
          ))}
        </div>
      )}
      <div className={styles.footer_container}>
        {isEditAllowed && (
          <Button
            label="Edit Offsite Creative"
            variant="tertiary"
            onClick={() => {
              handleSocialCreativeEdit(creative, adItemId);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default SocialCreativeDetailsDrawer;
