import { Button, carterColors, CarterInput, CarterMultiSelect, CarterSelect, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { Trash2Icon, ArrowRightIcon } from '@/lib/icons';
import { SelectList } from '@/types/common';
import { SSPFormInput } from '@/modules/yield/ssp-helpers/ssp.interface';
import styles from './ssp-site-row.module.scss';

interface ISSPSiteRow {
  platformList?: Array<SelectList>;
  remove: (index: number) => void;
  index: number;
}

const SSPSiteRow: React.FC<ISSPSiteRow> = props => {
  const { platformList, remove, index } = props;
  const { setFieldValue, values, errors } = useFormikContext<SSPFormInput>();
  const errorObject = errors?.siteId?.[index] as Record<'siteAddress' | 'platform' | 'assignedSiteIds', string>;
  return (
    <div className={styles.container}>
      <div className={styles.half_item}>
        <CarterInput
          placeholder="Enter Site Address"
          value={values.siteId[index].siteAddress}
          errorMessage={errorObject?.siteAddress}
          onChange={({ target }) => {
            setFieldValue(`siteId.${index}`, {
              ...values.siteId[index],
              siteAddress: target.value,
            });
          }}
        />
      </div>
      <div className={styles.half_item}>
        <CarterSelect
          placeholder="Select Platform"
          width="100%"
          value={values.siteId[index].platform}
          errorMessage={errorObject?.platform}
          options={platformList ?? []}
          onChange={({ target }) => {
            setFieldValue(`siteId.${index}`, {
              ...values.siteId[index],
              platform: target.value,
            });
          }}
        />
      </div>
      <div className={styles.icon}>
        <ArrowRightIcon />
      </div>
      <div className={styles.item}>
        <CarterMultiSelect
          options={[]}
          value={values.siteId[index].assignedSiteIds ?? []}
          freeSolo
          placeholder="Enter Site ID"
          noOptionsText="Please Insert Site ID and press Enter"
          isOptionEqualToValue={(opt, value) => opt === value}
          onChange={(e, value) => {
            setFieldValue(`siteId.${index}`, {
              ...values.siteId[index],
              assignedSiteIds: value,
            });
          }}
          renderItem={item => <Typography>{item}</Typography>}
        />
        {!!errorObject?.assignedSiteIds && (
          <div className={styles.error_message}>
            <Typography color={carterColors['red-500']}>{errorObject?.assignedSiteIds}</Typography>
          </div>
        )}
      </div>
      <Button
        variant="danger"
        icon={<Trash2Icon />}
        disabled={values.siteId?.length === 1}
        onClick={() => remove(index)}
      />
    </div>
  );
};

export default SSPSiteRow;
