import { CopyAdItemAdvanceInput } from 'types';
import { CarterAccordion, CarterCheckbox, carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDownIcon } from '@/lib/icons';
import Field from '@/components/field/field.component';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import styles from './duplicate-item-accordion.module.scss';

type TDuplicateItemAccordion = {
  entity: CopyAdItemAdvanceInput;
  index: number;
  handleEntityChange: (value: CopyAdItemAdvanceInput) => void;
  errors?: {
    name?: string;
    startDate?: string;
    endDate?: string;
    creatives?: Record<string, { name?: string }>;
  };
};

const FIFTEEN_SECONDS = 1000 * 15;

const DuplicateItemAccordion: React.FC<TDuplicateItemAccordion> = props => {
  const { entity, index, errors, handleEntityChange } = props;
  const entityRef = useRef(entity);
  const { timeZone } = useAccount();
  const [isImmediatelyChecked, setIsImmediatelyChecked] = useState<boolean>(false);
  const hasCreatives = Number(entity.creatives?.length) > 0;
  const startDateTimer = useRef<NodeJS.Timeout>();
  const latestEndDate = useRef(entity.endDate);

  useEffect(() => {
    latestEndDate.current = entity.endDate;
  }, [entity.endDate]);

  useEffect(() => {
    return () => {
      if (startDateTimer.current) {
        clearInterval(startDateTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    // workaround - need same entity during intervals
    entityRef.current = entity;
  }, [entity]);

  const handleFieldChange = (
    keyOrFields: keyof CopyAdItemAdvanceInput | Partial<CopyAdItemAdvanceInput>,
    value?: string,
  ) => {
    if (typeof keyOrFields === 'string') {
      handleEntityChange({ ...entity, [keyOrFields]: value });
    } else {
      handleEntityChange({ ...entity, ...keyOrFields });
    }
  };

  const handleImmediatelyCheckChange = (checked: boolean) => {
    const currentTime = DateTimeParser.tz(timeZone).utc();
    if (checked) {
      startDateTimer.current = setInterval(() => {
        const currentEntity = entityRef.current;
        handleFieldChange({
          ...currentEntity,
          startDate: DateTimeParser.tz(timeZone).utc(),
          endDate: latestEndDate.current,
        });
      }, FIFTEEN_SECONDS);
    } else {
      currentTime.add(1, 'hour').set('minute', 0).set('seconds', 0).set('milliseconds', 0);
      clearInterval(startDateTimer.current);
    }
    handleFieldChange({ startDate: currentTime, endDate: entity.endDate });
    setIsImmediatelyChecked(checked);
  };

  const handleCreativeNameChange = (creativeId: string, name: string) => {
    if (entity.creatives) {
      const updatedCreatives = entity.creatives.map(c => (c.id === creativeId ? { ...c, name: name || '' } : c));
      handleEntityChange({ ...entity, creatives: updatedCreatives });
    }
  };

  const minEndDateTime = useMemo(() => {
    const now = DateTimeParser.tz(timeZone);
    const parsedStartDate =
      typeof entity.startDate === 'string'
        ? DateTimeParser.tz(entity.startDate, timeZone)
        : entity.startDate?.clone?.() || now;
    return parsedStartDate.clone().add(1, 'hour');
  }, [entity.startDate, timeZone]);

  return (
    <div className={styles.container}>
      <CarterAccordion
        title={
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            {`Ad Item ${index + 1}`}
          </Typography>
        }
        hoverColor={carterColors['brand-100']}
        backgroundColor={carterColors['brand-100']}
        expandIcon={<ChevronDownIcon color={carterColors['brand-600']} />}
        defaultOpen
      >
        <div className={styles.accordion_inner_wrapper}>
          <div className={styles.field_row}>
            <Field label="Ad Item Name" required fullWidth errorMessage={errors?.name}>
              <CarterInput
                placeholder="Enter Ad Item Name"
                value={entity.name}
                onChange={({ target }) => handleFieldChange('name', target.value)}
              />
            </Field>
            <Field
              label="Start and End Date"
              required
              fullWidth
              errorMessage={errors?.startDate || errors?.endDate}
              RightComponent={() => (
                <div className={styles.immediate_wrapper}>
                  <CarterCheckbox
                    checked={!!isImmediatelyChecked}
                    onChange={({ target }) => {
                      handleImmediatelyCheckChange(target.checked);
                    }}
                    label="Start Immediately"
                  />
                </div>
              )}
            >
              <DateRangePicker
                value={{ startDate: entity.startDate, endDate: entity.endDate }}
                withTimezone
                calendarProps={{
                  startDatePicker: {
                    minDateTime: DateTimeParser.tz(timeZone).add(1, 'hour'),
                  },
                  endDatePicker: {
                    minDateTime: minEndDateTime,
                  },
                }}
                onChange={({ startDate, endDate }) => {
                  handleFieldChange({ startDate, endDate });
                }}
              />
            </Field>
          </div>
          <div className={styles.creatives_title}>
            <Typography variant="body-medium" color={carterColors['text-600']}>
              {hasCreatives ? `Linked Creative (${entity.creatives?.length})` : 'No Linked Creatives'}
            </Typography>
          </div>
          {hasCreatives && (
            <div className={styles.creatives_container}>
              {entity.creatives?.map((item, index) => (
                <Field label={`Creative ${index + 1}`} errorMessage={errors?.creatives?.[item.id]?.name}>
                  <CarterInput
                    placeholder="Enter Creative Name"
                    value={item.name || ''}
                    onChange={({ target }) => handleCreativeNameChange(item.id, target.value)}
                  />
                </Field>
              ))}
            </div>
          )}
        </div>
      </CarterAccordion>
    </div>
  );
};

export default DuplicateItemAccordion;
