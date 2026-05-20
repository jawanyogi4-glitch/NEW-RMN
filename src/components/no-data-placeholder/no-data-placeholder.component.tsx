import Image from 'next/image';
import { Typography } from 'shyftlabs-dsl';
import EmptyListImage from '@/assets/images/empty-list.svg';
import NoDataGif from '@/assets/animation/no-data.gif';
import styles from './no-data-placeholder.module.scss';

interface INoDataPlaceholder {
  title?: string;
  description?: string;
  className?: string;
  animated?: boolean;
}

const NoDataPlaceholder: React.FC<INoDataPlaceholder> = props => {
  const { className = '', animated = false, title = 'No Data Found', description = 'Please try again later' } = props;
  return (
    <div className={`${styles.empty_creative_container} ${className}`}>
      {animated ? <Image src={NoDataGif} alt="Empty Data Animation" /> : <Image src={EmptyListImage} alt="Empty List Image" />}
      <Typography variant="body-semibold">{title} </Typography>
      <Typography variant="caption-regular">{description}</Typography>
    </div>
  );
};

export default NoDataPlaceholder;
