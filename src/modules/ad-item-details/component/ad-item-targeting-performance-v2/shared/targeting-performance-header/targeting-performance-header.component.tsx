import React from 'react';
import { ButtonGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { Target, UserCheck } from 'lucide-react';
import { TargetingPerfDimension } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from './targeting-performance-header.module.scss';

export interface TargetingPerformanceHeaderProps {
  title: string;
  hideToggle?: boolean;
  isKeywords?: boolean;
  onToggleFilter?: (value: TargetingPerfDimension) => void;
}

const TargetingPerformanceHeader: React.FC<TargetingPerformanceHeaderProps> = ({
  title,
  hideToggle = false,
  isKeywords = false,
  onToggleFilter,
}) => {
  const { isPublisher } = useUser();

  const targetedDimension = isKeywords
    ? TargetingPerfDimension.KeywordTargeted
    : TargetingPerfDimension.PageCategoryTargeted;

  const userSearchedDimension = isKeywords
    ? TargetingPerfDimension.KeywordUserSearched
    : TargetingPerfDimension.PageCategoryUserSearched;

  return (
    <div className={styles.header_container}>
      <Typography variant="h3-semibold" color={carterColors['text-900']}>
        {title}
      </Typography>

      {isPublisher && !hideToggle && (
        <ButtonGroup
          buttons={[
            {
              label: 'Targeted',
              icon: <Target size={16} />,
              iconPosition: 'left',
              size: 'small',
            },
            {
              label: 'User Searched',
              icon: <UserCheck size={16} />,
              iconPosition: 'left',
              size: 'small',
            },
          ]}
          onClick={type => onToggleFilter?.(type === 'Targeted' ? targetedDimension : userSearchedDimension)}
        />
      )}
    </div>
  );
};

export default TargetingPerformanceHeader;
