import { PropsWithChildren } from 'react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { EditIcon } from '@/lib/icons';
import styles from './ad-item-config-wrapper.module.scss';

type TAdItemConfigWrapper = {
  title: React.ReactNode;
  handleEdit?: () => void;
};

const AdItemConfigWrapper: React.FC<PropsWithChildren<TAdItemConfigWrapper>> = props => {
  const { title, children, handleEdit } = props;
  return (
    <div className={styles.container}>
      <div className={styles.section_header}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          {title}
        </Typography>
        {handleEdit && (
          <Button variant="tertiary" className={styles.edit_icon} icon={<EditIcon size={18} />} onClick={handleEdit} />
        )}
      </div>
      {children}
    </div>
  );
};

export default AdItemConfigWrapper;
