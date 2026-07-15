import { useState } from 'react';
import { CarterAccordion, carterColors, Typography } from 'shyftlabs-dsl';
import { ChevronDownIcon, ChevronUpIcon, InfoIcon } from '@/lib/icons';
import styles from './best-practices-accordion.module.scss';

type BestPracticesAccordionProps = {
  items: string[];
};

const BestPracticesAccordion = ({ items }: BestPracticesAccordionProps) => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className={styles.accordion_wrapper} data-open={isOpen}>
      <CarterAccordion
        expanded={isOpen}
        onClick={open => setIsOpen(open)}
        backgroundColor={carterColors['brand-100']}
        headerPadding="12px 16px"
        contentPadding={0}
        expandIcon={
          isOpen ? (
            <ChevronUpIcon size={24} color={carterColors['brand-500']} />
          ) : (
            <ChevronDownIcon size={24} color={carterColors['brand-500']} />
          )
        }
        title={
          <div className={styles.accordion_title}>
            <InfoIcon size={20} color={carterColors['brand-500']} />
            <Typography variant="body-medium" color={carterColors['brand-700']}>
              Best Practices
            </Typography>
          </div>
        }
      >
        <div className={styles.accordion_body}>
          {items.map(item => (
            <div key={item} className={styles.accordion_body_item}>
              <Typography variant="caption-semibold">{item}</Typography>
            </div>
          ))}
        </div>
      </CarterAccordion>
    </div>
  );
};

export default BestPracticesAccordion;
