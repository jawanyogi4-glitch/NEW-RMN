import React, { useState, useEffect } from 'react';
import { Button, Typography } from 'shyftlabs-dsl';
import { ChevronLeftIcon, ChevronRightIcon } from '@/lib/icons';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import styles from '../styles/creative-preview-carousel.module.scss';

interface CreativePreviewCarouselProps {
  images: string[];
  autoPlay?: boolean;
  autoPlayInterval?: number;
  showIndicators?: boolean;
  showCounter?: boolean;
  className?: string;
}

const CreativePreviewCarousel: React.FC<CreativePreviewCarouselProps> = ({
  images = [],
  autoPlay = false,
  autoPlayInterval = 3000,
  showIndicators = true,
  showCounter = true,
  className = '',
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Auto-play functionality
  useEffect(() => {
    if (!autoPlay || images.length <= 1) return;

    const interval = setInterval(() => {
      handleNext();
    }, autoPlayInterval);

    return () => clearInterval(interval);
  }, [autoPlay, autoPlayInterval, currentIndex, images.length]);

  // Reset to first slide when images change
  useEffect(() => {
    setCurrentIndex(0);
  }, [images]);

  const handleNext = () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex(prevIndex => (prevIndex + 1) % images.length);
    setTimeout(() => setIsTransitioning(false), 300);
  };

  const handlePrevious = () => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex(prevIndex => (prevIndex - 1 + images.length) % images.length);
    setTimeout(() => setIsTransitioning(false), 300);
  };

  const goToSlide = (index: number) => {
    if (isTransitioning || index === currentIndex) return;
    setIsTransitioning(true);
    setCurrentIndex(index);
    setTimeout(() => setIsTransitioning(false), 300);
  };

  if (!images || images.length === 0) {
    return (
      <div className={`${styles.carousel_container} ${className}`}>
        <div className={styles.empty_state}>
          <Typography variant="body-regular" color="text-secondary">
            No images to preview
          </Typography>
        </div>
      </div>
    );
  }

  if (images.length === 1) {
    return (
      <div className={`${styles.carousel_container} ${className}`}>
        <div className={styles.single_image}>
          <CreativePreview content={images[0]} />
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.carousel_container} ${className}`}>
      {/* Main carousel content */}
      <div className={styles.carousel_content}>
        {/* Navigation arrows */}
        <Button
          className={`${styles.nav_button} ${styles.nav_prev}`}
          onClick={handlePrevious}
          disabled={isTransitioning}
          variant="tertiary"
          size="small"
          icon={<ChevronLeftIcon />}
          aria-label="Previous image"
        />

        {/* Image container */}
        <div className={styles.image_container}>
          <div
            className={styles.image_track}
            style={{
              transform: `translateX(-${currentIndex * 100}%)`,
              transition: isTransitioning ? 'transform 0.3s ease-in-out' : 'none',
            }}
          >
            {images.map((url, index) => (
              <div key={`${url}-${index}`} className={styles.image_slide}>
                <CreativePreview content={url} />
              </div>
            ))}
          </div>
        </div>

        <Button
          className={`${styles.nav_button} ${styles.nav_next}`}
          onClick={handleNext}
          disabled={isTransitioning}
          variant="tertiary"
          size="small"
          icon={<ChevronRightIcon />}
          aria-label="Next image"
        />

        {/* Counter */}
        {showCounter && (
          <div className={styles.counter}>
            <Typography variant="caption-semibold">
              {currentIndex + 1} of {images.length}
            </Typography>
          </div>
        )}
      </div>

      {/* Indicators */}
      {showIndicators && images.length > 1 && (
        <div className={styles.indicators}>
          {images.map((_, index) => (
            <button
              key={index}
              className={`${styles.indicator} ${index === currentIndex ? styles.indicator_active : ''}`}
              onClick={() => goToSlide(index)}
              disabled={isTransitioning}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CreativePreviewCarousel;
