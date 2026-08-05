import { Table, Typography } from 'carter-dsl';
import { AdItemMappingForSharedWallet } from 'types';
import { getLinkedAdItemColumns } from '../helpers/shared-wallet-details-drawer.helper';

interface ISharedWalletLinkedAdItemsTab {
  data?: Array<AdItemMappingForSharedWallet | null>;
}

const SharedWalletLinkedAdItemsTab: React.FC<ISharedWalletLinkedAdItemsTab> = ({ data = [] }) => {
  const columns = getLinkedAdItemColumns();
  const rows = data.filter((item): item is AdItemMappingForSharedWallet => Boolean(item));

  return (
    <Table
      columns={columns}
      data={rows}
      fixedColumns={{ left: 1 }}
      tableTitle={({ totalCount }) => <Typography>{`Items Found: ${totalCount}`}</Typography>}
    />
  );
};

export default SharedWalletLinkedAdItemsTab;
