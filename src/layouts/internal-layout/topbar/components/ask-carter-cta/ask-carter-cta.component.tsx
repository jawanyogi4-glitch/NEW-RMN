import Image from 'next/image';
import { Typography } from 'carter-dsl';
import EllipseIcon from '@/assets/images/chat-agent/Ellipse.svg';
import styles from './ask-carter-cta.module.scss';

interface AskCarterCtaProps {
  onClick: () => void;
}

const AskCarterCta: React.FC<AskCarterCtaProps> = ({ onClick }) => {
  return (
    <button type="button" className={styles.container} onClick={onClick} data-testid="ask-carter-button">
      <Image src={EllipseIcon} width={18} height={18} alt="Carter AI" className={styles.icon} />
      <Typography variant="label-default">Ask Carter</Typography>
    </button>
  );
};

export default AskCarterCta;
