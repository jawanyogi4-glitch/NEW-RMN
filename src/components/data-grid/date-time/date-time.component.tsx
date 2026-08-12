import { Typography, type TypographyVariant } from 'carter-dsl';
import { DATE_FORMAT } from '@/common/constants';
import useAccount from '@/contexts/account/account-data.hook';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import styles from './date-time.module.scss';

type TDateTime = {
  date?: Date | string;
  dateFormat?: string;
  dateStyle?: {
    color?: string;
    variant?: TypographyVariant;
  };
  roundOff?: boolean;
};

const DateTime: React.FC<TDateTime> = (props: TDateTime) => {
  const { date, dateStyle = {}, dateFormat = DATE_FORMAT.MMM_DD_YYYY, roundOff = false } = props;

  const { timeZone } = useAccount();

  if (!date) {
    return <Typography variant="body-medium">-</Typography>;
  }

  const { finalDate } = DateUtils.getFormattedDateTime({
    date,
    timeZone,
    dateFormat,
    roundOff,
  });

  return (
    <div className={styles.container}>
      <Typography variant="body-medium" {...dateStyle}>
        {finalDate}
      </Typography>
    </div>
  );
};

export default DateTime;
