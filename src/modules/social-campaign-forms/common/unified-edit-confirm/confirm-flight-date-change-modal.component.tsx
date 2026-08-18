import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Typography, carterColors } from 'carter-dsl';
import { CircleCheck, InfoIcon, TriangleAlert } from 'lucide-react';
import CarterDateTimeRangePicker from '@/components/carter-date-time-range-picker/carter-date-time-range-picker.component';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { CalendarIcon } from '@/lib/icons';
import UnifiedEditConfirmDialog from './unified-edit-confirm-dialog.component';
import {
  formatConfirmDateRange,
  formatConfirmDateTime,
  getMinEndDateTime,
  isAdItemWithinCampaignRange,
  validateConfirmCampaignDates,
  validateConfirmFlightDates,
} from './unified-edit-confirm.helper';
import styles from './unified-edit-confirm.module.scss';

type ConfirmFlightDateChangeModalProps = {
  open: boolean;
  adItemName?: string;
  previousStartDate?: string | null;
  previousEndDate?: string | null;
  initialStartDate?: DateTimeType | string | null;
  initialEndDate?: DateTimeType | string | null;
  campaignStartDate?: string | null;
  campaignEndDate?: string | null;
  onCancel: () => void;
  onConfirm: (payload: { startDate: DateTimeType; endDate: DateTimeType }) => void;
  isConfirming?: boolean;
};

const ConfirmFlightDateChangeModal: React.FC<ConfirmFlightDateChangeModalProps> = ({
  open,
  adItemName,
  previousStartDate,
  previousEndDate,
  initialStartDate,
  initialEndDate,
  campaignStartDate,
  campaignEndDate,
  onCancel,
  onConfirm,
  isConfirming,
}) => {
  const { timeZone } = useAccount();
  const [startDate, setStartDate] = useState<DateTimeType | null>(null);
  const [endDate, setEndDate] = useState<DateTimeType | null>(null);

  useEffect(() => {
    if (!open) return;
    setStartDate(initialStartDate ? DateTimeParser(initialStartDate) : null);
    setEndDate(initialEndDate ? DateTimeParser(initialEndDate) : null);
  }, [open, initialStartDate, initialEndDate]);

  const dateValidation = useMemo(
    () => validateConfirmFlightDates(startDate, endDate, campaignStartDate, campaignEndDate),
    [startDate, endDate, campaignStartDate, campaignEndDate],
  );

  const orderingValid = useMemo(() => validateConfirmCampaignDates(startDate, endDate).isValid, [startDate, endDate]);

  const withinCampaignRange = useMemo(() => {
    if (!startDate || !endDate || !orderingValid) return false;
    return isAdItemWithinCampaignRange(
      startDate.toISOString(),
      endDate.toISOString(),
      campaignStartDate,
      campaignEndDate,
    );
  }, [startDate, endDate, orderingValid, campaignStartDate, campaignEndDate]);

  const minEndDateTime = useMemo(() => getMinEndDateTime(startDate, timeZone), [startDate, timeZone]);

  const campaignStartBound = campaignStartDate ? DateTimeParser.utc(campaignStartDate).tz(timeZone) : undefined;
  const campaignEndBound = campaignEndDate ? DateTimeParser.utc(campaignEndDate).tz(timeZone) : undefined;

  const endPickerMin = useMemo(() => {
    if (!campaignStartBound) return minEndDateTime;
    return minEndDateTime.isAfter(campaignStartBound) ? minEndDateTime : campaignStartBound;
  }, [campaignStartBound, minEndDateTime]);

  const campaignRangeLabel = formatConfirmDateRange(campaignStartDate, campaignEndDate, timeZone);
  const dateErrorMessage = dateValidation.startDateError || dateValidation.endDateError;
  const validationMessage = dateValidation.isValid
    ? `Falls within the campaign's ${campaignRangeLabel} range.`
    : withinCampaignRange || !orderingValid
      ? dateErrorMessage
      : `Date outside the campaign's ${campaignRangeLabel} range.`;

  return (
    <UnifiedEditConfirmDialog
      open={open}
      icon={<CalendarIcon size={20} color={carterColors['brand-500']} />}
      title="Confirm flight date change"
      description={adItemName ? `${adItemName} · edited on the ad item page` : undefined}
      variant="neutral"
      onCancel={onCancel}
      onConfirm={() => {
        if (startDate && endDate && dateValidation.isValid) {
          onConfirm({ startDate, endDate });
        }
      }}
      confirmDisabled={!dateValidation.isValid}
      isConfirming={isConfirming}
      width="lg"
    >
      <div className={styles.content_container}>
        <Badge
          status="information"
          emphasis="subtle"
          size="medium"
          showLeadingIcon
          className={styles.badge_container}
          icon={<InfoIcon size={16} color={carterColors['orange-500']} />}
        >
          <Typography variant="label-large" color={carterColors['orange-500']}>
            Updating the flight dates for this unified ad item will affect all the channel ad items.
          </Typography>
        </Badge>
        <div>
          <Typography variant="body-medium" color={carterColors['text-secondary']}>
            Start and End Date<span className={styles.required}>*</span>
          </Typography>
          <div className={styles.date_fields}>
            <CarterDateTimeRangePicker
              className={styles.campaign_date_picker}
              value={{ startDate, endDate }}
              timeZone={timeZone}
              startMinimumDate={campaignStartBound}
              startMaximumDate={campaignEndBound}
              endMinimumDate={endPickerMin}
              endMaximumDate={campaignEndBound}
              onChange={({ startDate: nextStart, endDate: nextEnd }) => {
                if (nextStart) setStartDate(DateTimeParser(nextStart));
                if (nextEnd) setEndDate(DateTimeParser(nextEnd));
              }}
            />
            <div className={styles.previous_row}>
              <Typography variant="body-default" color={carterColors['text-secondary']}>
                Previously {formatConfirmDateTime(previousStartDate, timeZone)}
              </Typography>
              <Typography variant="body-default" color={carterColors['text-secondary']}>
                Previously {formatConfirmDateTime(previousEndDate, timeZone)}
              </Typography>
            </div>
            {dateErrorMessage && (
              <div className={styles.date_field_error}>
                <Typography variant="body-default" color={carterColors['red-700']}>
                  {dateErrorMessage}
                </Typography>
              </div>
            )}
          </div>
        </div>

        <Badge
          status={dateValidation.isValid ? 'positive' : 'negative'}
          emphasis="subtle"
          className={styles.badge_container}
          size="medium"
          showLeadingIcon
          icon={
            dateValidation.isValid ? (
              <CircleCheck size={16} color={carterColors['green-600']} />
            ) : (
              <TriangleAlert size={16} color={carterColors['red-700']} />
            )
          }
        >
          <Typography
            variant="label-large"
            color={dateValidation.isValid ? carterColors['green-600'] : carterColors['red-700']}
          >
            {validationMessage}
          </Typography>
        </Badge>
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default ConfirmFlightDateChangeModal;
