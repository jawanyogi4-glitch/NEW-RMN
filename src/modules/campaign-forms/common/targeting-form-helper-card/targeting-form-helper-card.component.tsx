import React from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from './targeting-form-helper-card.module.scss';

interface ITargetingFormHelperCard {
  className?: string;
  content: Array<{
    title: string;
    subTitle?: string;
    content: Array<React.ReactNode> | React.ReactNode;
  }>;
  mode?: 'import' | 'update';
}

const TargetingFormHelperCard: React.FC<ITargetingFormHelperCard> = props => {
  const { content, className = '' } = props;
  return (
    <div className={`${styles.container} ${className}`}>
      {content.map(item => (
        <div className={styles.info_container} key={item.title}>
          <Typography variant="caption-medium" fontFamily="Roboto" color={carterColors['text-900']}>
            {item.title}
          </Typography>
          {item.subTitle && (
            <Typography variant="caption-regular" fontFamily="Roboto" color={carterColors['text-800']}>
              {item.subTitle}
            </Typography>
          )}
          {Array.isArray(item.content) ? (
            <ul className={styles.list_container}>
              {item.content.map((subItem, index) => (
                <li key={index}>
                  <Typography variant="caption-regular" fontFamily="Roboto" color={carterColors['text-800']}>
                    {subItem}
                  </Typography>
                </li>
              ))}
            </ul>
          ) : (
            <Typography variant="caption-regular" fontFamily="Roboto" color={carterColors['text-800']}>
              {item.content}
            </Typography>
          )}
        </div>
      ))}
    </div>
  );
};

export default TargetingFormHelperCard;
