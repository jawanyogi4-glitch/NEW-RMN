import { carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { YieldInventoryAdTagPerformance } from 'types';
import { getInventoryColumnsYield } from '../../yield-helpers/yield-table.helpers';
import styles from '../top-performing-advertisers/top-performing-advertisers.module.scss';

export type InventoryList = {
  params: {
    isLoading: boolean;
    inventory: YieldInventoryAdTagPerformance[];
  };
};
const InventoryYieldLevel = (props: InventoryList) => {
  const { isLoading, inventory } = props.params;

  const columns = getInventoryColumnsYield();

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Inventory Level
        </Typography>
      </div>
      <DataTable
        loading={isLoading}
        data={inventory ?? []}
        columns={columns as any}
        enableColumnHiding={false}
        hidePagination
        fixedColumns={{ left: 1, right: 0 }}
        skeletonLength={inventory?.length}
      />
    </div>
  );
};

export default InventoryYieldLevel;
