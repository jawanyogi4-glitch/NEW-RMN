import React from 'react';
import { Typography } from 'shyftlabs-dsl';
import { X } from 'lucide-react';
import { Drawer } from '@/lib/material-ui';
import styles from '../styles/campaign-overview-drawer.module.scss'; // Reuse styles or create new ones

interface AdItemDetailsDrawerProps {
  open: boolean;
  onClose: () => void;
  adItemId: string;
}

const AdItemDetailsDrawer: React.FC<AdItemDetailsDrawerProps> = ({ open, onClose, adItemId }) => {
  return (
    <Drawer
      anchor="right"
      onClose={onClose}
      open={open}
      sx={{
        '& .MuiDrawer-paper': {
          width: '500px', // Usually narrower than the main drawer
          borderRadius: 2,
          mx: 2,
          mt: 2,
          mb: 2,
          maxHeight: 'calc(100vh - 64px)',
          zIndex: 1301, // Ensure this is higher than the first drawer if needed
        },
      }}
    >
      <div className={styles.drawer_container}>
        <div className={styles.header}>
          <Typography variant="body-semibold">Ad Item Details: {adItemId}</Typography>
          <button onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className={styles.body}>{/* Content specific to the Ad Item goes here */}</div>
      </div>
    </Drawer>
  );
};

export default AdItemDetailsDrawer;
