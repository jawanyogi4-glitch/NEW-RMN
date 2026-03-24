import React from 'react';
import { Monitor, Smartphone, Square, Maximize } from 'lucide-react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import styles from '../styles/social-creative-carousel.module.scss';

interface AspectRatioSelectorProps {
  availableAspectRatios: string[];
  selectedAspectRatio: string;
  onAspectRatioChange: (ratio: string) => void;
}

const getAspectRatioIcon = (ratio: string) => {
  switch (ratio) {
    case '1:1':
      return <Square className={styles.aspect_ratio_icon} />;
    case '4:5':
      return <Monitor className={styles.aspect_ratio_icon} />;
    case '9:16':
      return <Smartphone className={styles.aspect_ratio_icon} />;
    case '16:9':
      return <Maximize className={styles.aspect_ratio_icon} />;
    case '6:5':
      return <Square className={styles.aspect_ratio_icon} />;
    default:
      return <Square className={styles.aspect_ratio_icon} />;
  }
};

const AspectRatioSelector: React.FC<AspectRatioSelectorProps> = ({
  availableAspectRatios,
  selectedAspectRatio,
  onAspectRatioChange,
}) => {
  if (availableAspectRatios.length === 0) return null;

  return (
    <div className={styles.aspect_ratios_container}>
      <Typography variant="caption-regular" textAlign="center" color={carterColors['text-600']}>
        Available Aspect Ratios
      </Typography>
      <div className={styles.aspect_ratio_list}>
        {availableAspectRatios.map(ratio => (
          <Button
            key={ratio}
            variant={ratio === selectedAspectRatio ? 'primary' : 'secondary'}
            size="small"
            icon={getAspectRatioIcon(ratio)}
            onClick={() => onAspectRatioChange(ratio)}
            label={ratio}
            className={`${styles.aspect_ratio_tag} ${selectedAspectRatio === ratio ? styles.active : ''}`}
          />
        ))}
      </div>
    </div>
  );
};

export default AspectRatioSelector;
