import React from 'react';
import { Button, CarterRadio, StatusChip, Typography } from 'shyftlabs-dsl';
import { SupplySidePlatform } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from './sspTile.module.scss';

interface ISSPTile {
  item: SupplySidePlatform;
  isSelected?: boolean;
  setSelectedSSP: React.Dispatch<React.SetStateAction<string>>;
  onStatusClick: (row: any, status: string) => void;
}

const SSPTile: React.FC<ISSPTile> = props => {
  const {
    item: { status, id, sspName, logoURL },
    isSelected,
    setSelectedSSP,
    onStatusClick,
  } = props;
  const { permission } = useUser();
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        {permission?.YIELD.fullAccess ? (
          <CarterRadio label={sspName} checked={isSelected} onChange={() => setSelectedSSP(id)} />
        ) : (
          <Typography variant="body-semibold">{sspName}</Typography>
        )}
        <StatusChip label={status} />
      </div>
      <div className={styles.logo}>
        <img src={logoURL || 'https://placehold.co/120x40'} width={120} height={40} alt="SSP-log" />
      </div>

      <div className={styles.actionButtons}>
        <Button
          label={status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
          variant={status === 'ACTIVE' ? 'danger' : 'active'}
          onClick={() => onStatusClick({ id }, status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}
        />
      </div>
    </div>
  );
};

export default SSPTile;
