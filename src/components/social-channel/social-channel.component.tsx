import Image from 'next/image';
import { Maybe } from 'types';
import { Tooltip } from 'carter-dsl';
import styles from './social-channel.module.scss';

interface ISocialChannel {
  name?: Maybe<string>;
  logoUrl: string;
}

const SocialChannel: React.FC<ISocialChannel> = props => {
  const { name, logoUrl } = props;

  return (
    <div className={styles.container}>
      <Tooltip title={name}>
        <Image src={logoUrl} alt={name as string} width={30} height={20} objectFit="contain" />
      </Tooltip>
    </div>
  );
};

export default SocialChannel;
