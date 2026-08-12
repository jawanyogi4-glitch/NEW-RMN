import { carterColors, Chips, Typography } from 'shyftlabs-dsl';
import { AdTargetingSectionData, CohortItem, YoutubeTargetingItem } from '../../helpers/ad-targeting.helper';
import styles from '../../styles/ad-item-drawer.module.scss';

interface IAdTargetingTabProps {
  targetingData: AdTargetingSectionData | null;
}

const TargetingSection = ({ title, items }: { title: string; items: string[] }) => {
  if (items.length === 0) return null;

  return (
    <div className={styles.targeting_card}>
      <div className={styles.targeting_card_header}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          {title}
        </Typography>
      </div>
      <div className={styles.targeting_card_body}>
        <Chips
          className={styles.targeting_chip_item}
          options={items}
          getLabel={(item: string) => (
            <Typography color={carterColors['brand-600']} trimLength={40}>
              {item}
            </Typography>
          )}
        />
      </div>
    </div>
  );
};

const YoutubeTargetingSection = ({ title, items }: { title: string; items: YoutubeTargetingItem[] }) => {
  if (items.length === 0) return null;

  return (
    <div className={styles.targeting_card}>
      <div className={styles.targeting_card_header}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          {title}
        </Typography>
      </div>
      <div className={styles.targeting_card_body}>
        <Chips
          className={styles.targeting_chip_item}
          options={items}
          getLabel={(item: YoutubeTargetingItem) => (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              style={{ textDecoration: 'none' }}
            >
              <Typography color={carterColors['brand-600']} trimLength={40}>
                {item.label}
              </Typography>
            </a>
          )}
        />
      </div>
    </div>
  );
};

const AdTargetingTab = ({ targetingData }: IAdTargetingTabProps) => {
  if (!targetingData) {
    return (
      <div className={styles.ad_targeting_tab_content}>
        <Typography variant="body-regular" color={carterColors['text-600']}>
          No targeting data available
        </Typography>
      </div>
    );
  }

  const {
    pageCategories,
    keywords,
    geoLocations,
    devices,
    platforms,
    placements,
    genders,
    ageRanges,
    operatingSystems,
    cohorts,
    targetingYoutubeChannel,
    targetingYoutubeVideo,
  } = targetingData;
  const hasBottomRow =
    devices.length > 0 || platforms.length > 0 || placements.length > 0 || genders.length > 0 || ageRanges.length > 0;

  return (
    <div className={styles.ad_targeting_tab_content}>
      <Typography variant="body-large-bold" color={carterColors['text-900']}>
        Ad Targeting
      </Typography>

      <div className={styles.targeting_sections_wrapper}>
        <TargetingSection title="Page Category / Interest Groups" items={pageCategories} />
        <TargetingSection title="Keywords" items={keywords} />
        <TargetingSection title="Geo-Locations" items={geoLocations} />

        {hasBottomRow && (
          <div className={styles.targeting_bottom_row}>
            <TargetingSection title="Devices" items={devices} />
            <TargetingSection title="Platforms" items={platforms} />
            <TargetingSection title="Placements" items={placements} />
            <TargetingSection title="Gender" items={genders} />
            <TargetingSection title="Age" items={ageRanges} />
          </div>
        )}

        <TargetingSection title="Operating Systems" items={operatingSystems} />
        <YoutubeTargetingSection title="YouTube Channels" items={targetingYoutubeChannel} />
        <YoutubeTargetingSection title="YouTube Videos" items={targetingYoutubeVideo} />

        {cohorts.length > 0 && (
          <div className={styles.targeting_card}>
            <div className={styles.targeting_card_header}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                Cohorts
              </Typography>
            </div>
            <div className={styles.targeting_card_body}>
              <Chips
                className={styles.targeting_chip_item}
                options={cohorts}
                getLabel={(cohort: CohortItem) => (
                  <Typography color={carterColors['brand-600']} trimLength={40}>
                    {cohort.name}
                  </Typography>
                )}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdTargetingTab;
