import React from 'react';
import { carterColors, CarterSelect, Typography } from 'shyftlabs-dsl';
import { Check, Info } from 'lucide-react';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { MediaPlanVersionIdObject, TransformedVersionGroupsType } from '../helpers/media-plan-types';
import styles from './version-selector.module.scss';

interface IVersionSelectorProps {
  versionLookup: Record<string, MediaPlanVersionIdObject>;
  versionGroups: TransformedVersionGroupsType[];
  currentMediaPlanId: string;
  onVersionChange: (mediaPlanId: string) => void;
  isLoading?: boolean;
}

const VersionSelector: React.FC<IVersionSelectorProps> = ({
  versionLookup,
  versionGroups,
  currentMediaPlanId,
  onVersionChange,
  isLoading = false,
}) => {
  const handleChange = (event: any) => {
    const selectedMediaPlanId = event.target.value;
    if (!selectedMediaPlanId) return;
    onVersionChange(selectedMediaPlanId);
  };

  // Find the latest (highest) version string in the group that contains the current URL ID
  const currentGroupLatestVersionString = React.useMemo(
    () =>
      versionGroups.find(g => g.versions?.some(v => v.mediaPlan?.id === currentMediaPlanId))?.versions?.[0]
        ?.versionString ?? null,
    [versionGroups, currentMediaPlanId],
  );

  // filter array with only one record with .0 version but change its value to top version
  const transformed: { majorVersion: any; versions: any[] }[] = [];

  versionGroups.forEach(group => {
    if (!group.versions?.length) return;

    const highestVersion = group.versions[0];
    const zeroVersion = group.versions.find(v => v.versionString.endsWith('.0'));

    if (!zeroVersion) return;

    transformed.push({
      majorVersion: group.majorVersion,
      versions: [
        {
          ...zeroVersion,
          mediaPlan: {
            ...zeroVersion.mediaPlan,
            id: highestVersion.mediaPlan.id,
          },
        },
      ],
    });
  });

  // Flatten version groups into options array
  const options = React.useMemo(() => {
    const opts: Array<{ label: string; value: string; renderLabel: React.ReactNode }> = [];

    transformed?.forEach(group => {
      group.versions?.forEach(version => {
        // Only show major versions (versionString doesn't include "manual" or "auto") & need to show version with .0 only
        const versionString = version?.versionString || '';
        const isMajorVersion =
          !versionString.toLowerCase().includes('manual') &&
          !versionString.toLowerCase().includes('auto') &&
          versionString.includes('.0');

        if (isMajorVersion) {
          opts.push({
            label: `Version ${version?.versionString || ''}`,
            value: `${version?.mediaPlan?.id}`,
            renderLabel: (
              <div className={styles.version_option}>
                <div className={styles.version_info}>
                  <Typography
                    variant={currentMediaPlanId === version?.mediaPlan?.id ? 'body-semibold' : 'body-regular'}
                  >
                    Version {version?.versionString}{' '}
                  </Typography>
                  <DateTime
                    date={version?.mediaPlan?.createdAt as string}
                    dateFormat={DATE_FORMAT.MMM_DD_YYYY}
                    hideTime
                    dateStyle={{
                      variant: currentMediaPlanId === version?.mediaPlan?.id ? 'caption-semibold' : 'caption-regular',
                      color: carterColors['text-400'],
                    }}
                  />
                </div>
                <div className={styles.check_icon}>
                  <Check
                    color={
                      currentMediaPlanId === version?.mediaPlan?.id
                        ? carterColors['brand-600']
                        : carterColors['grey-400']
                    }
                    width={16}
                    height={16}
                  />
                </div>
              </div>
            ),
          });
        }
      });
    });

    return opts;
  }, [versionGroups, currentMediaPlanId]);

  options.push({
    label: 'Auto-created when system detects changes',
    value: null as any,

    renderLabel: (
      <div className={styles.info_option} aria-disabled="true">
        <Info width={16} height={16} color={carterColors['text-400']} style={{ marginRight: 4 }} />
        <Typography variant="caption-regular" color={carterColors['text-400']}>
          Auto-created when system detects changes
        </Typography>
      </div>
    ),
  });

  if (isLoading) {
    return (
      <div className={styles.version_selector}>
        <Typography variant="body-regular" color={carterColors['text-700']}>
          Loading versions...
        </Typography>
      </div>
    );
  }

  if (!versionGroups || versionGroups.length === 0) {
    return null;
  }

  return (
    <div className={styles.version_selector}>
      <span className={styles.current_version}>
        Version {currentGroupLatestVersionString ?? versionLookup[currentMediaPlanId]?.versionString}{' '}
        {versionLookup[currentMediaPlanId]?.mediaPlan?.status !== 'EXPIRED' ? '(Current)' : ''}
      </span>

      <div className={styles.select_wrapper}>
        {/* will change when use carter-dsl select */}
        <CarterSelect
          onChange={handleChange}
          options={options}
          placeholder="Select version"
          width="100px"
          dropdownWidth="300px"
          clearable={false}
          noBorder={true}
        />
      </div>
    </div>
  );
};

export default VersionSelector;
