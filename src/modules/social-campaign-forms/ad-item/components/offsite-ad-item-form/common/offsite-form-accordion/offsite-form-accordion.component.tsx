import React, { PropsWithChildren, ReactNode } from 'react';
import { CarterAccordion, Typography, carterColors } from 'shyftlabs-dsl';
import { ChevronDownIcon } from '@/lib/icons';
import styles from './offsite-form-accordion.module.scss';

export interface OffsiteFormAccordionProps {
  title: string;
  /** Secondary line (Roboto 14 / text-600 in Carter-Unified node 11171:341507). */
  subtitle?: ReactNode;
  defaultOpen?: boolean;
}

const hasSubtitle = (subtitle: ReactNode | undefined): boolean => {
  if (subtitle == null) return false;
  if (typeof subtitle === 'string') return subtitle.trim().length > 0;
  return true;
};

const OffsiteFormAccordion: React.FC<PropsWithChildren<OffsiteFormAccordionProps>> = ({
  title,
  subtitle,
  children,
  defaultOpen = true,
}) => {
  return (
    <CarterAccordion
      variant="minimal"
      defaultOpen={defaultOpen}
      // headerHeight={65}
      headerPadding="0px"
      contentPadding="0px"
      backgroundColor="transparent"
      expandIcon={
        <div className={styles.expand_icon_button} aria-hidden>
          <ChevronDownIcon color={carterColors['text-800']} />
        </div>
      }
      title={
        <div className={styles.header_titles}>
          <Typography variant="h2-semibold" color={carterColors['text-900']}>
            {title}
          </Typography>
          {hasSubtitle(subtitle) && (
            <Typography variant="body-regular" color={carterColors['text-600']}>
              {subtitle}
            </Typography>
          )}
        </div>
      }
      themeProps={{
        container: { className: styles.accordion_container },
      }}
    >
      <div className={styles.accordion_body}>{children}</div>
    </CarterAccordion>
  );
};

export default OffsiteFormAccordion;
