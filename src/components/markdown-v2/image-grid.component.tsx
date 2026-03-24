import React, { useState } from 'react';
import styles from './image-grid.module.scss';

interface ImageGridProps {
  images: string[];
  maxImages?: number;
  onAddImageToInput?: (imageUrl: string) => Promise<void>;
}

export const ImageGrid: React.FC<ImageGridProps> = ({ images, maxImages = 4, onAddImageToInput }) => {
  const [, setSelectedImage] = useState<string | null>(null);

  // Limit images to maxImages
  const displayImages = images.slice(0, maxImages);

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl);
  };

  const handleDownload = (imageUrl: string, index: number) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `generated-image-${index + 1}.jpg`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getGridClass = () => {
    if (displayImages.length === 1) return styles.gridSingle;
    if (displayImages.length === 2) return styles.gridTwo;
    if (displayImages.length === 3) return styles.gridThree;
    return styles.gridFour;
  };

  return (
    <>
      <div className={`${styles.imageGrid} ${getGridClass()}`}>
        {displayImages.map((imageUrl, index) => (
          <div key={index} className={styles.imageContainer} onClick={() => handleImageClick(imageUrl)}>
            <img src={imageUrl} alt={`Generated image ${index + 1}`} className={styles.image} loading="lazy" />
            <div className={styles.imageOverlay}>
              {onAddImageToInput && (
                <button
                  className={styles.addToInputButton}
                  onClick={e => {
                    e.stopPropagation();
                    onAddImageToInput(imageUrl);
                  }}
                  title="Add to input"
                >
                  +
                </button>
              )}
              <button
                className={styles.downloadButton}
                onClick={e => {
                  e.stopPropagation();
                  handleDownload(imageUrl, index);
                }}
                title="Download image"
              >
                ↓
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};
