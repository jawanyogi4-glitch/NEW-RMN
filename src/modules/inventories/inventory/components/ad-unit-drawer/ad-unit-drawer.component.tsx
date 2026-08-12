import { useRouter } from 'next/router';
import { useMemo } from 'react';
import useSWR from 'swr';
import { SlotType } from 'types';
import { Chip, Drawer, Typography, carterColors } from 'carter-dsl';
import { convertToTitleCase } from '@/common/helpers';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import { CircularProgress } from '@/lib/material-ui';
import styles from './ad-unit-drawer.module.scss';

interface IAdUnitDetailsDrawerProps {
  open: boolean;
  handleClose: () => void;
  adUnitId: string;
}

const AdUnitDrawer: React.FC<IAdUnitDetailsDrawerProps> = props => {
  const router = useRouter();
  const { open, handleClose, adUnitId } = props;
  const { permission } = useUser();
  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const { data, isLoading } = useSWR(adUnitId ? { key: 'ad-slot-by-id-for-details', id: adUnitId } : null, payload =>
    adSlotService.getAdSlotById({ id: payload.id }, { silent: true }),
  );

  const { data: assignedAdvertisers } = useSWR(
    { key: 'advertiserList', eligibleAdvertiserIds: data?.adSlotById?.advertiserIds },
    payload => {
      if (Number(payload.eligibleAdvertiserIds?.length) > 0) {
        return advertiserService.getAdvertisersByIds(payload.eligibleAdvertiserIds ?? [], { silent: true });
      }
      return undefined;
    },
  );

  const adUnit = data?.adSlotById;
  const advertisers = assignedAdvertisers?.data?.advertisersByIds ?? [];

  return (
    <Drawer
      open={open}
      drawerWidth="md"
      onOpenChange={nextOpen => {
        if (!nextOpen) handleClose();
      }}
      header={{
        title: adUnit?.name ?? 'Ad Unit Details',
        description: "View this ad unit's configuration and the placements it's included in.",
        onClose: handleClose,
      }}
      actions={
        hasInventoryEditAccess
          ? [
              {
                children: 'Cancel',
                variant: 'secondary',
                onClick: handleClose,
              },
              {
                children: 'Edit Ad Unit',
                variant: 'primary',
                onClick: () => router.push(`${ROUTES.INVENTORY.EDIT_AD_UNIT}/${adUnit?.id}`),
                disabled: isLoading || !adUnit?.id,
              },
            ]
          : undefined
      }
    >
      <div className={styles.container}>
        {isLoading ? (
          <div className={styles.loader}>
            <CircularProgress size={32} sx={{ color: carterColors['brand-600'] }} />
          </div>
        ) : (
          data && (
            <div className={styles.body}>
              <div className={styles.detailsSection}>
                <div className={styles.detailItem}>
                  <Typography variant="body-strong" color={carterColors['text-tertiary']}>
                    Ad Size
                  </Typography>
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    {adUnit?.slotType === SlotType.Display ? adUnit?.adSize : 'Fluid Size'}
                  </Typography>
                </div>
                <div className={styles.detailItem}>
                  <Typography variant="body-strong" color={carterColors['text-tertiary']}>
                    Page Type
                  </Typography>
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    {convertToTitleCase(adUnit?.pageType ?? '')}
                  </Typography>
                </div>
                <div className={styles.detailItem}>
                  <Typography variant="body-strong" color={carterColors['text-tertiary']}>
                    Target Window
                  </Typography>
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    {convertToTitleCase(adUnit?.targetWindow ?? '')}
                  </Typography>
                </div>
                <div className={styles.detailItem}>
                  <Typography variant="body-strong" color={carterColors['text-tertiary']}>
                    Ad Serve Type
                  </Typography>
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    {convertToTitleCase(adUnit?.adServeType ?? '')}
                  </Typography>
                </div>
                <div className={styles.detailItem}>
                  <Typography variant="body-strong" color={carterColors['text-tertiary']}>
                    Floor Price
                  </Typography>
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    {adUnit?.floorPrice}
                  </Typography>
                </div>
              </div>

              <div className={styles.placementSection}>
                <Typography variant="body-strong" color={carterColors['text-tertiary']}>
                  Limit to Advertiser
                </Typography>
                {advertisers.length > 0 ? (
                  <div className={styles.chipContainer}>
                    {advertisers.map(item => (
                      <Chip label={item?.name ?? ''} key={`${item?.id}`} intent="neutral" size="small" />
                    ))}
                  </div>
                ) : (
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    Unassigned
                  </Typography>
                )}
              </div>

              <div className={styles.placementSection}>
                <Typography variant="body-strong" color={carterColors['text-tertiary']}>
                  Included in Placement
                </Typography>
                {Number(adUnit?.placementNames?.length) > 0 ? (
                  <div className={styles.chipContainer}>
                    {adUnit?.placementNames?.map((item, index) => (
                      <Chip label={item} key={`${item}${index}`} intent="neutral" size="small" />
                    ))}
                  </div>
                ) : (
                  <Typography variant="body-strong" color={carterColors['text-primary']}>
                    Unassigned
                  </Typography>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </Drawer>
  );
};

export default AdUnitDrawer;
