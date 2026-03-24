import Image from 'next/image';
import { Maybe } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from './social-channel.module.scss';

interface ISocialChannel {
  name?: Maybe<string>;
  logoUrl: string;
  redirectUrl?: Maybe<string>;
}

const SocialChannel: React.FC<ISocialChannel> = props => {
  const { name, logoUrl, redirectUrl } = props;

  const handleOnClick = () => {
    if (typeof window !== 'undefined' && redirectUrl) {
      window.open(redirectUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const isClickable = !!redirectUrl;

  return (
    <button type="button" className={styles.container} onClick={handleOnClick} data-clickable={!!redirectUrl}>
      <Image src={logoUrl} alt={name as string} width={30} height={20} objectFit="contain" />
      <Typography color={isClickable ? carterColors['links-blue'] : carterColors['text-800']}>{name}</Typography>
    </button>
  );
};

export default SocialChannel;
