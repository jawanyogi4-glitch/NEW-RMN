import { carterColors, Chips, Typography } from 'shyftlabs-dsl';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { AlertTriangleIcon } from '@/lib/icons';
import styles from './creative-missing-assets.module.scss';

interface ICreativeMissingAsset {
  missingPlacements?: Array<{
    channelName?: string;
    logoUrl?: string;
    placements: Array<string>;
  }>;
  /** Default: image (display). Use `video` or `audio` for those creative types. */
  assetKind?: 'image' | 'video' | 'audio';
}

const ASSET_KIND_NOUN: Record<NonNullable<ICreativeMissingAsset['assetKind']>, string> = {
  image: 'image',
  video: 'video',
  audio: 'audio',
};

const CreativeMissingAssets: React.FC<ICreativeMissingAsset> = props => {
  const { missingPlacements = [], assetKind = 'image' } = props;
  const noun = ASSET_KIND_NOUN[assetKind];

  if (!missingPlacements.length) {
    return null;
  }

  return (
    <div className={styles.container}>
      <FormHeaderSnippet
        title="Missing Assets"
        subTitle={`The following placements are selected but have no ${noun}. Add a creative for each before saving.`}
        iconVariant="warning"
        icon={<AlertTriangleIcon fill={carterColors['yellow-500']} color={carterColors['yellow-200']} />}
      />
      <div className={styles.body_container}>
        {missingPlacements.map((item, index) => {
          return (
            <div key={`${item.channelName ?? 'channel'}-${index}`} className={styles.placement_card}>
              <div className={styles.channel_info_wrapper}>
                {item.logoUrl ? (
                  <img src={item.logoUrl} alt={`${item.channelName} logo`} className={styles.channel_logo} />
                ) : null}
                <div>
                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                    {item.channelName}
                  </Typography>
                  <Typography variant="caption-medium" color={carterColors['text-600']}>
                    {item.placements?.length} placements missing
                  </Typography>
                </div>
              </div>
              <div className={styles.placements_container}>
                <Chips options={item.placements} className={styles.chip_item} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CreativeMissingAssets;
