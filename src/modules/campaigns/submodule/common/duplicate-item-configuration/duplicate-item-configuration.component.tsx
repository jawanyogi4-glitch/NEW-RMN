import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { CopyAdItemAdvanceInput } from 'types';
import { useMemo, useState } from 'react';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { ChevronLeftIcon } from '@/lib/icons';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import DuplicateDialogHeader from '../duplicate-dialog-header/duplicate-dialog-header.component';
import styles from './duplicate-item-configuration.module.scss';
import DuplicateItemAccordion from './duplicate-item-accordion/duplicate-item-accordion.component';

type TDuplicateItemConfiguration = {
  items: CopyAdItemAdvanceInput[];
  duplicateFor?: 'campaign' | 'ad-item';
  handleClose: () => void;
  handleBack: () => void;
  handleNext: (values: CopyAdItemAdvanceInput[]) => void;
};

type AdItemErrors = {
  name?: string;
  startDate?: string;
  endDate?: string;
  creatives?: Record<string, { name?: string }>;
};

const DuplicateItemConfiguration: React.FC<TDuplicateItemConfiguration> = props => {
  const { items: initialItems = [], duplicateFor = 'campaign', handleBack, handleClose, handleNext } = props;
  const { timeZone } = useAccount();

  const { adItemsCount, creativesCount } = useMemo(() => {
    const adItemsCount = initialItems.length;
    const creativesCount = initialItems.reduce((acc, curr) => (acc += Number(curr.creatives?.length) || 0), 0);
    return { adItemsCount, creativesCount };
  }, [initialItems]);

  const [entities, setEntities] = useState<CopyAdItemAdvanceInput[]>(initialItems);
  const [errors, setErrors] = useState<Record<string, AdItemErrors | undefined>>();

  const validateEntity = (item: CopyAdItemAdvanceInput) => {
    const errors: AdItemErrors = {};
    const now = DateTimeParser().tz(timeZone);
    const start =
      typeof item.startDate === 'string' ? DateTimeParser(item.startDate).utc(true).tz(timeZone) : item.startDate;
    const end = typeof item.endDate === 'string' ? DateTimeParser(item.endDate).utc(true).tz(timeZone) : item.endDate;

    if (!item.name?.trim()) {
      errors.name = 'Ad Item name is required';
    }

    if (!now.subtract(1, 'minutes').isBefore(start)) {
      errors.startDate = 'Start date must be in the future';
    }

    if (end.diff(start, 'minutes') < 60) {
      errors.endDate = 'End date must be at least 1 hour after start';
    }

    if (item.creatives?.length) {
      const creativeErrors: Record<string, { name?: string }> = {};
      item.creatives.forEach(c => {
        if (!c.name?.trim()) {
          creativeErrors[c.id] = { name: 'Creative name is required' };
        }
      });

      if (Object.keys(creativeErrors).length > 0) {
        errors.creatives = creativeErrors;
      }
    }

    return Object.keys(errors).length ? errors : undefined;
  };

  const validateAllAdItems = (adItems: CopyAdItemAdvanceInput[]) => {
    const newErrors: Record<string, AdItemErrors> = {};

    adItems.forEach(item => {
      const error = validateEntity(item);
      if (error) {
        newErrors[item.id] = error;
      }
    });

    return newErrors;
  };

  const handleEntityChange = (updatedEntity: CopyAdItemAdvanceInput) => {
    setEntities(prev => prev.map(entity => (entity.id === updatedEntity.id ? updatedEntity : entity)));
    const error = validateEntity(updatedEntity);
    setErrors(prev => ({
      ...prev,
      [updatedEntity.id]: error,
    }));
  };

  const handleSubmit = () => {
    const allErrors = validateAllAdItems(entities);
    const hasErrors = Object.keys(allErrors).length > 0;

    setErrors(prev => ({
      ...prev,
      ...allErrors,
    }));

    if (!hasErrors) {
      const finalEntities = entities.map(entity => ({
        ...entity,
        startDate: DateUtils.getStartDateInUTC(entity.startDate, timeZone),
        endDate: DateUtils.getEndDateInUTC(entity.endDate, timeZone),
      }));
      handleNext(finalEntities);
    }
  };

  return (
    <div className={styles.container}>
      <DuplicateDialogHeader
        {...(duplicateFor === 'ad-item' && {
          title: 'Review & Updated your Ad Item',
          subtitle: 'Your Ad Item will be duplicated. Adjust details before launch',
        })}
        icon={<ChevronLeftIcon />}
        onIconClick={handleBack}
        ActionComponent={
          <>
            <Button size="small" variant="tertiary" label="Cancel" onClick={handleClose} />
            <Button size="small" label="Confirm" onClick={handleSubmit} />
          </>
        }
      />
      <div className={styles.body_container}>
        <div className={styles.warning_container}>
          <Typography variant="body-regular" color={carterColors['red-700']}>
            The wallet will not be assigned to duplicated Ad Item.
          </Typography>
        </div>
        <div className={styles.overall_counter}>
          <Typography variant="body-medium" color={carterColors['text-800']}>
            Selected Ad Item: {adItemsCount}
          </Typography>
          <Typography variant="body-medium" color={carterColors['text-800']}>
            Selected Creative: {creativesCount}
          </Typography>
        </div>
        {entities.map((item, index) => (
          <DuplicateItemAccordion
            key={item.id}
            index={index}
            entity={item}
            handleEntityChange={handleEntityChange}
            errors={errors?.[item.id]}
          />
        ))}
      </div>
    </div>
  );
};

export default DuplicateItemConfiguration;
