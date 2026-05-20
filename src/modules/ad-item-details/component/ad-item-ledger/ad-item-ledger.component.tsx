import { carterColors, DataTable, Typography } from 'shyftlabs-dsl';
import { AdItem } from 'types';
import { numericHelper } from '@/common/helpers';
import { getAdItemLedgerColumns, useAdItemLedgerList } from '../../helper/ad-item-ledger.helper';
import styles from './ad-item-ledger.module.scss';

interface AdItemLedgerProps {
  adItem: AdItem;
  availableBalance: number;
}

const AdItemLedger: React.FC<AdItemLedgerProps> = ({ adItem, availableBalance }) => {
  const { table, isLoading } = useAdItemLedgerList({ adItemId: adItem.id as string });
  const columns = getAdItemLedgerColumns();

  return (
    <div className={styles.container}>
      <div className={styles.budger_container}>
        <div className={styles.budget_card}>
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            Available Balance
          </Typography>
          <Typography variant="h3-semibold" color={carterColors['text-900']}>
            {numericHelper(availableBalance, {
              append: '$',
              appendPosition: 'start',
              trimTo: 5,
              shorten: true,
            })}
          </Typography>
        </div>
      </div>
      <div className={styles.table_container}>
        <DataTable
          columns={columns}
          data={table.list}
          pagination={table.pagination}
          onPaginationChange={table.handlePagination}
          loading={isLoading}
          enableColumnHiding={false}
        />
      </div>
    </div>
  );
};

export default AdItemLedger;
