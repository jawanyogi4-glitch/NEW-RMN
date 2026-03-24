import React from 'react';
import { carterColors, Chips, Typography } from 'shyftlabs-dsl';
import { UnifiedCreativeSize } from 'types';
import styles from '../styles/social-creative-carousel.module.scss';

import { PlacementObject } from '../types';

interface PlacementInfoProps {
  creativeSizesForCurrentRatio: UnifiedCreativeSize[];
  placementsForCurrentRatio: PlacementObject[];
  selectedAspectRatio: string;
  currentResolution: string;
  dspCodesForCurrentRatio: string[];
  currentCreativeSize?: UnifiedCreativeSize;
}

const PlacementInfo: React.FC<PlacementInfoProps> = ({
  creativeSizesForCurrentRatio,
  placementsForCurrentRatio,
  selectedAspectRatio,
  currentResolution,
  dspCodesForCurrentRatio,
  currentCreativeSize,
}) => {
  if (creativeSizesForCurrentRatio.length === 0 && placementsForCurrentRatio.length === 0) {
    return null;
  }

  return (
    <div className={styles.placement_container}>
      {creativeSizesForCurrentRatio.length > 0 ? (
        <>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            Available DSP platforms for {selectedAspectRatio} aspect ratio:
          </Typography>
          <div className={styles.placement_list}>
            <Chips
              options={Array.from(new Set(dspCodesForCurrentRatio))
                .map(dspCode => dspCode.replace('_', ' '))
                .filter(label => label && typeof label === 'string')}
            />
          </div>
          <Typography variant="caption-semibold" color={carterColors['text-600']}>
            Resolution: {currentResolution}
          </Typography>
          {currentCreativeSize && (
            <>
              {currentCreativeSize.description && (
                <Typography variant="caption-regular" color={carterColors['text-600']}>
                  Description: {currentCreativeSize.description}
                </Typography>
              )}
              {currentCreativeSize.width && currentCreativeSize.height && (
                <Typography variant="caption-regular" color={carterColors['text-600']}>
                  Exact Dimensions: {currentCreativeSize.width}px × {currentCreativeSize.height}px
                </Typography>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            Following selected placements can use {selectedAspectRatio} aspect ratio:
          </Typography>
          <div className={styles.placement_list}>
            <Chips
              options={placementsForCurrentRatio
                .map(placement => placement?.label)
                .filter(label => label && typeof label === 'string')}
            />
          </div>
          <Typography variant="caption-semibold" color={carterColors['text-600']}>
            Resolution: {currentResolution}
          </Typography>
        </>
      )}
    </div>
  );
};

export default PlacementInfo;