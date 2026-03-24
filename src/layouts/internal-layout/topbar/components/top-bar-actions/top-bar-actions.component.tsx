import React from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { TopBarActionItemProps, TopBarActionsProps } from '@/types/topbar';
import styles from './top-bar-actions.module.scss';

const TopBarActions: React.FC<TopBarActionsProps> = ({ actionList }) => {
  const router = useRouter();
  const handleActionClick = (path: string) => {
    router.push(path);
  };

  return (
    <div className={styles.container} data-testid="top-bar-actions-container">
      <div className={styles.actions_container}>
        {actionList?.map((action: TopBarActionItemProps) => {
          return (
            <div
              key={action?.name}
              className={styles.item_row}
              onClick={() => handleActionClick(action.route)}
              role="button"
              tabIndex={0}
            >
              {action.icon}
              <Typography variant="body-large-semibold" fontSize="sm" color={carterColors['text-900']}>
                {action.name}
              </Typography>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TopBarActions;
