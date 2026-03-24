import { useRouter } from 'next/router';
import { useMemo } from 'react';
import useSWR from 'swr';
import { SlotType } from 'types';
import { Button, carterColors, Chip, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import { convertToTitleCase } from '@/common/helpers';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import useUser from '@/contexts/user-data/user-data.hook';
import ROUTES from '@/common/routes';
import PageHeader from '@/components/page-header/page-header.component';
import styles from '../styles/details-drawer.module.scss';

interface IDetailsDrawerProps {
  handleClose: () => void;
  adUnit: string;
}

const DetailsDrawer: React.FC<IDetailsDrawerProps> = props => {
  const router = useRouter();
  const { handleClose, adUnit } = props;
  const { permission } = useUser();
  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const { data } = useSWR({ key: 'adSlot', adUnit }, payload =>
    adSlotService.getAdSlotById(payload.adUnit, { silent: true }),
  );

  const { data: assignedAdvertisers } = useSWR(
    { key: 'advertiserList', eligibleAdvertiserIds: data?.advertiserIds },
    payload => {
      if (Number(payload.eligibleAdvertiserIds?.length) > 0) {
        return advertiserService.getAdvertisersByIds(payload.eligibleAdvertiserIds ?? []);
      }
      return undefined;
    },
  );

  return (
    <div className={styles.container}>
      <PageHeader
        title="Ad Unit Details"
        ActionComponent={() => <Button size="small" icon={<CloseIcon />} variant="text-only" onClick={handleClose} />}
      />
      {data && (
        <div className={styles.body}>
          <div className={styles.detailsBody}>
            <div className={styles.titleSection}>
              <Typography variant="body-large-semibold" trimLength={25} color={carterColors['text-700']}>
                {data.name}
              </Typography>
            </div>
            <div className={styles.detailsSection}>
              <div className={styles.detailItem}>
                <Typography variant="body-medium" color={carterColors['text-800']}>
                  Ad Size
                </Typography>
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {data.slotType === SlotType.Display ? data.adSize : 'Fluid Size'}
                </Typography>
              </div>
              <div className={styles.detailItem}>
                <Typography variant="body-medium" color={carterColors['text-800']}>
                  Page Type
                </Typography>
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {convertToTitleCase(data.pageType)}
                </Typography>
              </div>
              <div className={styles.detailItem}>
                <Typography variant="body-medium" color={carterColors['text-800']}>
                  Target Window
                </Typography>
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {convertToTitleCase(data.targetWindow)}
                </Typography>
              </div>
              <div className={styles.detailItem}>
                <Typography variant="body-medium" color={carterColors['text-800']}>
                  Ad Serve Type
                </Typography>
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {convertToTitleCase(data.adServeType)}
                </Typography>
              </div>
              <div className={styles.detailItem}>
                <Typography variant="body-medium" color={carterColors['text-800']}>
                  Floor Price
                </Typography>
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {data.floorPrice}
                </Typography>
              </div>
            </div>
            <div className={styles.placementSection}>
              <Typography variant="body-medium" color={carterColors['text-800']}>
                Included in Placement
              </Typography>
              {data.placementNames.length > 0 ? (
                <div className={styles.chipContainer}>
                  {data.placementNames.map((item, index) => (
                    <Chip label={item} key={`${item}${index}`} />
                  ))}
                </div>
              ) : (
                <Typography variant="body-semibold">Unassigned</Typography>
              )}
            </div>
            <div className={styles.placementSection}>
              <Typography variant="body-regular">Limit to Advertiser</Typography>
              {assignedAdvertisers?.data?.advertisersByIds?.length ? (
                <div className={styles.chipContainer}>
                  {assignedAdvertisers?.data?.advertisersByIds?.map(item => (
                    <Chip label={item?.name} key={`${item?.id}`} />
                  ))}
                </div>
              ) : (
                <Typography variant="body-semibold">Unassigned</Typography>
              )}
            </div>
          </div>
        </div>
      )}
      {hasInventoryEditAccess && (
        <div className={styles.footerSection}>
          <Button label="Cancel" variant="text-only" onClick={handleClose} />
          <Button
            label="Edit Ad Unit"
            variant="primary"
            onClick={() => router.push(`${ROUTES.INVENTORY.EDIT_AD_UNIT}/${data?.id}`)}
          />
        </div>
      )}
    </div>
  );
};

export default DetailsDrawer;
