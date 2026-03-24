import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from 'shyftlabs-dsl';
import styles from '../styles/social-creative-carousel.module.scss';

interface CarouselNavigationButtonsProps {
  onPrevious: () => void;
  onNext: () => void;
  showNavigation: boolean;
}

const CarouselNavigationButtons: React.FC<CarouselNavigationButtonsProps> = ({
  onPrevious,
  onNext,
  showNavigation,
}) => {
  if (!showNavigation) return null;

  return (
    <>
      <Button
        onClick={onPrevious}
        className={`${styles.carousel_nav_btn} ${styles.prev}`}
        icon={<ChevronLeft size={20} />}
      />
      <Button
        onClick={onNext}
        className={`${styles.carousel_nav_btn} ${styles.next}`}
        icon={<ChevronRight size={20} />}
      />
    </>
  );
};

export default CarouselNavigationButtons;