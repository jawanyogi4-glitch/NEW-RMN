import { ColumnDef, createColumnHelper } from 'shyftlabs-dsl';
import { Wallet } from 'types';
import { LabelToolTip } from '@/components/tooltip';

export const getFundColumns = () => {
  const columnHelper = createColumnHelper<Wallet>();
  const columns: ColumnDef<Wallet, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: '',
      cell: info => <LabelToolTip label={info.getValue()} />,
    }),
  );
  return columns;
};
