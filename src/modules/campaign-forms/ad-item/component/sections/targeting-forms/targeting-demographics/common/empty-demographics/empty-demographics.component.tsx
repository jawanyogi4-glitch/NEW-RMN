import Image from "next/image";
import { carterColors, Typography } from "shyftlabs-dsl";
import EmptyLocation from '@/assets/images/empty_location.png';
import styles from './empty-demographics.module.scss';

const EmptyDemographics = ({
  title,
  description,
  extraSpace,
}: {
  title: string;
  description: string;
  extraSpace?: boolean;
}) => {
  return (
    <div className={styles.container} data-extra-space={extraSpace}>
      <Image src={EmptyLocation} alt="No Location Selected" />
      <Typography variant="body-medium" color={carterColors['text-800']}>
        {title}
      </Typography>
      <Typography variant="caption-regular" textAlign="center" color={carterColors['grey-700']}>
        {description}
      </Typography>
    </div>
  );
};

export default EmptyDemographics;