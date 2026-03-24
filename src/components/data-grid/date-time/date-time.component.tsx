import { Typography, TypographyVariant } from 'shyftlabs-dsl';
import { DATE_FORMAT } from '@/common/constants';
import useAccount from '@/contexts/account/account-data.hook';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import styles from './date-time.module.scss';

type TDateTime = {
  date?: Date | string;
  hideTime?: boolean;
  dateFormat?: string;
  timeFormat?: string;
  dateStyle?: {
    color?: string;
    variant?: TypographyVariant;
    fontWeight?: any;
  };
  roundOff?: boolean;
};

const DateTime: React.FC<TDateTime> = (props: TDateTime) => {
  const {
    date,
    dateStyle = {},
    hideTime = false,
    dateFormat = DATE_FORMAT.MMM_DD_YYYY,
    timeFormat = 'HH:mm',
    roundOff = false,
  } = props;

  const { timeZone } = useAccount();

  if (!date) {
    return <Typography>-</Typography>;
  }

  const { finalDate, finalTime } = DateUtils.getFormattedDateTime({
    date,
    timeZone,
    dateFormat,
    timeFormat,
    roundOff,
  });

  return (
    <div className={styles.container}>
      <Typography {...dateStyle}>{finalDate}</Typography>
      {!hideTime && <Typography variant="caption-regular">{finalTime}</Typography>}
    </div>
  );
};

export default DateTime;
