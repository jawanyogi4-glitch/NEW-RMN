import { useMemo } from 'react';
import useSWR from 'swr';
import { Maybe, StatusType, UnifiedCreative, UnifiedPlacementAsset } from 'types';
import { Button, carterColors, Chip, Typography } from 'shyftlabs-dsl';
import { isDisplayHtmlAssetType } from '@/common/helpers/display-asset-preview.helper';
import { Skeleton } from '@/lib/material-ui';
import { convertToTitleCase } from '@/common/helpers';
import { CALL_TO_ACTIONS_OPTIONS } from '@/common/picker-options';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { useCreativeHelper } from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import { resolveLinkedPlacements } from '@/modules/social-campaign-details/helpers/native-creative-preview.helper';
import UnifiedCreativePreviewCard from './unified-creative-preview-card/unified-creative-preview-card.component';
import UnifiedNativeCreativeDetailSection from './unified-native-creative-detail-section/unified-native-creative-detail-section.component';
import styles from './unified-creative-details.drawer.module.scss';

interface UnifiedCreativeDetailsDrawerProps {
  creativeId: Maybe<string>;
  /** Passed through to each placement preview card. */
  showPreviewPlacementBar?: boolean;
}

const SKELETON_FIELDS = [
  { id: 'type', labelWidth: '32%' },
  { id: 'status', labelWidth: '36%' },
  { id: 'cta', labelWidth: '28%' },
  { id: 'created', labelWidth: '44%' },
  { id: 'updated', labelWidth: '40%' },
  { id: 'destination', labelWidth: '52%' },
] as const;

const UnifiedCreativeDetailsDrawerSkeleton: React.FC = () => (
  <>
    <div className={styles.header_container}>
      <div className={styles.name_container}>
        <Skeleton variant="rounded" width={50} height={25} className={styles.skeleton_chip} />
        <Skeleton variant="rounded" height={24} className={styles.skeleton_title} />
      </div>
    </div>
    <div className={styles.body_container}>
      {SKELETON_FIELDS.map(({ id, labelWidth }) => (
        <div key={id} className={styles.skeleton_field}>
          <Skeleton variant="rounded" width={labelWidth} height={14} />
          <Skeleton variant="rounded" width="100%" height={32} className={styles.skeleton_value} />
        </div>
      ))}
    </div>
  </>
);

const CreativeTypeField: React.FC<{ label: string; value: React.ReactNode; className?: string }> = ({
  label,
  value,
  className,
}) => {
  return (
    <div className={`${styles.creative_type_field}${className ? ` ${className}` : ''}`}>
      <Typography variant="caption-medium" color={carterColors['text-600']}>
        {label}
      </Typography>
      {typeof value === 'string' ? (
        <Typography variant="caption-medium" color={carterColors['text-900']}>
          {value}
        </Typography>
      ) : (
        value
      )}
    </div>
  );
};

const UnifiedCreativeDetailsDrawer: React.FC<UnifiedCreativeDetailsDrawerProps> = ({ creativeId }) => {
  const unifiedCreativeService = useMemo(() => new UnifiedCreativeService(), []);

  const { handleCreativeEdit } = useCreativeHelper();
  const { hasFullAccess } = useSocialCampaignPermission();

  const { data: creative, isLoading } = useSWR(
    creativeId ? { key: 'unified-creative-details', creativeId } : null,
    payload => unifiedCreativeService.getUnifiedCreativeById({ id: payload.creativeId }, { silent: true }),
  );

  const isEditable = ![StatusType.Inactive, StatusType.Pending, StatusType.Completed].includes(
    creative?.status as StatusType,
  );

  const ctaValue =
    CALL_TO_ACTIONS_OPTIONS.find(option => option.value === creative?.callToAction)?.label ?? creative?.callToAction;

  const showSkeleton = Boolean(creativeId) && isLoading;

  const assetType = useMemo(() => {
    if (creative?.type === 'VIDEO' || creative?.type === 'CTV') {
      return 'video';
    }
    if (creative?.type === 'DISPLAY') {
      return 'image';
    }
    if (creative?.type === 'AUDIO') {
      return 'audio';
    }
    return 'other';
  }, [creative?.type]);

  const isNativeCreative = creative?.type === 'NATIVE';

  const hasDisplayHtmlPlacements = useMemo(
    () => creative?.placementAssets?.some(a => isDisplayHtmlAssetType(a?.assetType)) ?? false,
    [creative],
  );

  const displayHtmlPreviewAsset = useMemo(() => {
    if (!hasDisplayHtmlPlacements) return null;
    const assets = creative?.placementAssets ?? [];
    return (assets.find(a => isDisplayHtmlAssetType(a?.assetType) && (a as any)?.backupImageUrl) ??
      assets.find(a => isDisplayHtmlAssetType(a?.assetType))) as UnifiedPlacementAsset | null;
  }, [hasDisplayHtmlPlacements, creative]);

  const linkedPlacements = useMemo(
    () => (isNativeCreative && creative ? resolveLinkedPlacements(creative as UnifiedCreative) : []),
    [creative, isNativeCreative],
  );

  if (showSkeleton) {
    return (
      <div className={styles.container}>
        <UnifiedCreativeDetailsDrawerSkeleton />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.name_container}>
          <Chip label={creative?.id ?? ''} disabled />
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            {creative?.name ?? ''}
          </Typography>
        </div>
        {hasFullAccess && isEditable && (
          <Button
            size="small"
            variant="tertiary"
            label="Edit Creative"
            onClick={() => handleCreativeEdit(creative as UnifiedCreative)}
          />
        )}
      </div>

      <div className={styles.body_container}>
        <CreativeTypeField label="Type" value={convertToTitleCase(creative?.type as string)} />
        <CreativeTypeField label="Status" value={getStatusChipForSocialCampaign(creative as UnifiedCreative)} />
        <CreativeTypeField label="CTA" value={ctaValue} />
        <CreativeTypeField
          label="Created At"
          value={
            <DateTime
              date={creative?.createdAt}
              hideTime
              dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
              dateStyle={{ color: carterColors['text-900'], variant: 'caption-medium' }}
            />
          }
        />
        <CreativeTypeField
          label="Updated At"
          value={
            <DateTime
              date={creative?.updatedAt}
              hideTime
              dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
              dateStyle={{ color: carterColors['text-900'], variant: 'caption-medium' }}
            />
          }
        />
        <CreativeTypeField
          label="Destination URL"
          value={
            <Hyperlink target="_blank" label={creative?.destinationUrl ?? ''} url={creative?.destinationUrl ?? ''} />
          }
        />
        {linkedPlacements.length > 0 ? (
          <CreativeTypeField
            className={styles.linked_placements_field}
            label="Linked Placements"
            value={
              <div className={styles.linked_placements_chip_row}>
                {linkedPlacements.map(placement => (
                  <div key={placement.placementId} className={styles.placement_chip}>
                    {placement.logoUrl ? <img src={placement.logoUrl} alt="" /> : null}
                    <Typography variant="caption-medium" color={carterColors['text-800']}>
                      {placement.label}
                    </Typography>
                  </div>
                ))}
              </div>
            }
          />
        ) : null}
      </div>

      {isNativeCreative ? (
        <div className={styles.native_detail_wrapper}>
          <UnifiedNativeCreativeDetailSection creative={creative as UnifiedCreative} ctaLabel={ctaValue ?? undefined} />
        </div>
      ) : (
        <div className={styles.placement_preview_container}>
          <Typography variant="body-medium" color={carterColors['text-600']}>
            {hasDisplayHtmlPlacements ? 'Creative Preview' : 'Placement Preview'}
          </Typography>
          <div className={styles.preview_container}>
            {hasDisplayHtmlPlacements ? (
              displayHtmlPreviewAsset ? (
                <UnifiedCreativePreviewCard asset={displayHtmlPreviewAsset} assetType={assetType} hidePlacementBar />
              ) : (
                <Typography variant="body-regular" color={carterColors['text-600']}>
                  No preview media available for this creative.
                </Typography>
              )
            ) : (
              (creative?.placementAssets ?? []).map(asset => (
                <UnifiedCreativePreviewCard
                  key={asset?.placementId ?? asset?.assetUrl}
                  asset={asset as UnifiedPlacementAsset}
                  assetType={assetType}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UnifiedCreativeDetailsDrawer;
