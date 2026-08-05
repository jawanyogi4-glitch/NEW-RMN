import { AdItemMappingForSharedWallet } from 'types';
import { DataTable } from 'shyftlabs-dsl';
import { getSharedWalletLinkedAdColumns } from '@/modules/wallet-details/components/wallet-drawers/shared-wallet-details/helper/shared-wallet-details.helper';

interface ISharedWalletLinkedAds {
  data?: Array<AdItemMappingForSharedWallet>;
}

const SharedWalletLinkedAds: React.FC<ISharedWalletLinkedAds> = props => {
  const { data = [] } = props;
  const columns = getSharedWalletLinkedAdColumns();
  return <DataTable data={data} enableColumnHiding={false} columns={columns} fixedColumns={{ left: 1, right: 0 }} />;
};

export default SharedWalletLinkedAds;
