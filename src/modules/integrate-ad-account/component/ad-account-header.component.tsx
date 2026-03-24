import { Typography } from 'shyftlabs-dsl';
import Image from 'next/image';
import styles from '../styles/integrate-ad-account.module.scss';

interface IAdAccountHeaderProps {
  selectedDSP: string;
  logoUrl: string;
}

const AdAccountHeader = ({ selectedDSP, logoUrl }: IAdAccountHeaderProps) => {
  return (
    <div className={styles.action_header}>
      <div className={styles.left}>
        {<Image src={logoUrl} alt="channel_logo" height={50} width={50} unoptimized />}
        <div className={styles.details}>
          <Typography variant="body-semibold">Getting Started with {selectedDSP}</Typography>
          <Typography variant="caption-regular">
            Connect your {selectedDSP} Ad Account to publish campaigns directly from our platform.
          </Typography>
        </div>
      </div>
    </div>
  );
};

export default AdAccountHeader;
