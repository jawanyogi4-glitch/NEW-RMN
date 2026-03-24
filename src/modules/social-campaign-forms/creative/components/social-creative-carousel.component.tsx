import React, { useMemo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { PLACEMENTS } from '@/modules/social-campaign-forms/ad-item/helper/placement-helper';
import styles from '../styles/social-creative-carousel.module.scss';
import { UnifiedCreativeCarouselProps, PlacementObject } from '../types';
import { useCarouselNavigation } from '../hooks/useCarouselNavigation';
import { useAspectRatioManager } from '../hooks/useAspectRatioManager';
import CarouselNavigationButtons from './CarouselNavigationButtons';
import AspectRatioSelector from './AspectRatioSelector';
import PlacementInfo from './PlacementInfo';

const SocialCreativeCarousel: React.FC<UnifiedCreativeCarouselProps> = ({
  images,
  selectedPlacements,
  showIndicators = true,
  showCounter = true,
  format = 'IMAGE',
  adType,
  unifiedCreativeSizes = [],
  selectedCreativeSizes = [],
}) => {
  const { currentImageIndex, nextImage, prevImage, goToImage } = useCarouselNavigation({ images });

  const selectedPlacementObjects = useMemo((): PlacementObject[] => {
    return PLACEMENTS.filter(p => selectedPlacements.includes(p.placement_id));
  }, [selectedPlacements]);

  const {
    selectedAspectRatio,
    setSelectedAspectRatio,
    availableAspectRatios,
    creativeSizesForCurrentRatio,
    placementsForCurrentRatio,
    currentResolution,
    dspCodesForCurrentRatio,
    currentCreativeSize,
    containerStyle,
  } = useAspectRatioManager({
    unifiedCreativeSizes,
    selectedCreativeSizes,
    adType,
    selectedPlacements: selectedPlacementObjects,
  });

  if (!images || images.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.no_data_container}>
          <Typography variant="body-medium">Upload Creatives to preview Ad</Typography>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.container}>
        {/* Format Sticker at top of container */}

        <div className={styles.carousel_container}>
          <div 
            className={styles.carousel_wrapper} 
            style={availableAspectRatios.length === 0 ? {} : containerStyle}
          >
            <div className={`${styles.tag} ${format === 'VIDEO' ? styles.video_tag : styles.image_tag}`}>
              <Typography variant="caption-regular" color={carterColors['white']}>
                {format === 'VIDEO' ? 'Video' : 'Image'}
              </Typography>
            </div>
            {format === 'IMAGE' && images && images[currentImageIndex] && (
              <img
                key={`carousel-image-${currentImageIndex}`}
                src={images[currentImageIndex]}
                alt={`Creative ${currentImageIndex + 1}`}
                className={`${styles.carousel_image} ${availableAspectRatios.length === 0 ? styles.no_aspect_ratio : ''}`}
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  console.error('Image failed to load:', images[currentImageIndex], e);
                }}
              />
            )}

            {format === 'VIDEO' && images && images[currentImageIndex] && (
              <video
                key={`carousel-video-${currentImageIndex}`}
                className={styles.carousel_video}
                preload="auto"
                controls
                autoPlay
                loop
                muted
                playsInline
                onError={(e: React.SyntheticEvent<HTMLVideoElement>) => {
                  console.error('Video failed to load:', images[currentImageIndex], e);
                }}
              >
                <source src={images[currentImageIndex]} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            )}

            <CarouselNavigationButtons onPrevious={prevImage} onNext={nextImage} showNavigation={images.length > 1} />

            {images.length > 1 && showCounter && (
              <div className={styles.carousel_counter}>
                <Typography variant="body-regular">
                  {currentImageIndex + 1} / {images.length}
                </Typography>
              </div>
            )}
          </div>

          {images.length > 1 && showIndicators && (
            <div className={styles.carousel_indicators}>
              {images.map((_, index) => (
                <div
                  key={index}
                  onClick={() => goToImage(index)}
                  className={`${styles.indicator_dot} ${index === currentImageIndex ? styles.active : ''}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {availableAspectRatios.length > 0 && (
        <AspectRatioSelector
          availableAspectRatios={availableAspectRatios}
          selectedAspectRatio={selectedAspectRatio}
          onAspectRatioChange={setSelectedAspectRatio}
        />
      )}

      <PlacementInfo
        creativeSizesForCurrentRatio={creativeSizesForCurrentRatio}
        placementsForCurrentRatio={placementsForCurrentRatio}
        selectedAspectRatio={selectedAspectRatio}
        currentResolution={currentResolution}
        dspCodesForCurrentRatio={dspCodesForCurrentRatio}
        currentCreativeSize={currentCreativeSize}
      />
    </div>
  );
};

export default SocialCreativeCarousel;
