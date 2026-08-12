import React, { useMemo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { PLACEMENTS } from '@/modules/social-campaign-forms/ad-item/helper/placement-helper';
import logger from '@/common/logger';
import styles from '../styles/social-creative-carousel.module.scss';
import { UnifiedCreativeCarouselProps, PlacementObject } from '../types';
import { useCarouselNavigation } from '../hooks/useCarouselNavigation';
import { useAspectRatioManager } from '../hooks/useAspectRatioManager';
import CarouselNavigationButtons from './CarouselNavigationButtons';
import AspectRatioSelector from './AspectRatioSelector';
import PlacementInfo from './PlacementInfo';
import UnifiedCreativeAudioPreview from './unified-creative-form/common/unified-creative-audio-preview/unified-creative-audio-preview.component';

const SocialCreativeCarousel: React.FC<UnifiedCreativeCarouselProps> = ({
  images,
  imageAspectRatios,
  compact = false,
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

  let tagModifierClass = styles.image_tag;
  let formatStickerLabel = 'Image';
  if (format === 'VIDEO') {
    tagModifierClass = styles.video_tag;
    formatStickerLabel = 'Video';
  } else if (format === 'AUDIO') {
    tagModifierClass = styles.audio_tag;
    formatStickerLabel = 'Audio';
  }

  if (!images || images.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.no_data_container}>
          <Typography variant="body-medium">Upload Creatives to preview Ad</Typography>
        </div>
      </div>
    );
  }

  const showMultipleNavigation = images.length > 1 && format !== 'AUDIO';

  return (
    <div>
      <div className={styles.container}>
        {/* Format Sticker at top of container */}

        <div className={styles.carousel_container}>
          <div
            className={`${styles.carousel_wrapper} ${compact ? styles.compact : ''}`}
            style={
              availableAspectRatios.length > 0
                ? containerStyle
                : imageAspectRatios?.[currentImageIndex]
                ? { aspectRatio: imageAspectRatios[currentImageIndex].replace(':', '/') }
                : {}
            }
          >
            <div className={`${styles.tag} ${tagModifierClass}`}>
              <Typography variant="caption-regular" color={carterColors['white']}>
                {formatStickerLabel}
              </Typography>
            </div>
            {format === 'IMAGE' && images && images[currentImageIndex] && (
              <img
                key={`carousel-image-${currentImageIndex}`}
                src={images[currentImageIndex]}
                alt={`Creative ${currentImageIndex + 1}`}
                className={`${styles.carousel_image} ${
                  compact ? styles.compact : availableAspectRatios.length === 0 ? styles.no_aspect_ratio : ''
                }`}
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  console.error('Image failed to load:', images[currentImageIndex], e);
                }}
              />
            )}

            {format === 'VIDEO' && images && images[currentImageIndex] && (
              <video
                key={`carousel-video-${images[currentImageIndex]}`}
                className={styles.carousel_video}
                preload="auto"
                controls
                autoPlay
                loop
                muted
                playsInline
                onError={(e: React.SyntheticEvent<HTMLVideoElement>) => {
                  logger.error('Video failed to load:', images[currentImageIndex], e);
                }}
              >
                <source src={images[currentImageIndex]} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            )}

            {format === 'AUDIO' && (
              <div key={`carousel-audio-${currentImageIndex}`} className={styles.carousel_audio}>
                <UnifiedCreativeAudioPreview url={images[currentImageIndex]} />
              </div>
            )}

            {showMultipleNavigation && (
              <CarouselNavigationButtons onPrevious={prevImage} onNext={nextImage} showNavigation={images.length > 1} />
            )}

            {showMultipleNavigation && showCounter && (
              <div className={styles.carousel_counter}>
                <Typography variant="body-regular">
                  {currentImageIndex + 1} / {images.length}
                </Typography>
              </div>
            )}
          </div>

          {showMultipleNavigation && showIndicators && (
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
