import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Advertiser, SectionType, UserAdvanced } from 'types';
import { DataTable, Tooltip, Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import UsersService from '@/services/users/users.service';
import { truncateString } from '@/common/helpers';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from '../styles/users-drawer.module.scss';
import { userCompositionColumns } from '../helpers/advertiser-column.helper';

interface IUsersDrawerProps {
  handleClose: () => void;
  advertiser: Advertiser;
}

const UsersDrawer: React.FC<IUsersDrawerProps> = props => {
  const { handleClose, advertiser } = props;
  const usersService = useMemo(() => new UsersService(), []);
  const advertiserId = advertiser.id;
  const [pageFilter, setPageFilter] = useState({
    pageNo: 1,
    pageSize: 10,
  });
  const { data, isLoading } = useSWR({ key: 'getAllUsersListAdvertiser', ...pageFilter, ...advertiser }, () =>
    usersService.getAllUsers(
      {
        page: pageFilter.pageNo,
        pageSize: pageFilter.pageSize,
        filters: { advertiserId, section: SectionType.User },
      },
      { silent: true },
    ),
  );

  const users = data?.data?.usersAdvanced;
  const { platformScope } = useAccountFeatures();
  const columns = userCompositionColumns({ platformScope });
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography>Assigned User</Typography>
        <CloseIcon onClick={handleClose} />
      </div>
      <div className={styles.body_field}>
        <div className={styles.advertiser_field}>
          <label>Advertiser</label>
          <Tooltip title={advertiser.name || ''}>
            <Typography>{truncateString(advertiser.name || '', 50)}</Typography>
          </Tooltip>
        </div>

        <DataTable
          columns={columns}
          loading={isLoading}
          data={(users?.content as Array<UserAdvanced>) ?? []}
          pagination={{
            pageNo: Number(pageFilter.pageNo),
            pageSize: Number(pageFilter.pageSize),
            totalCount: users?.totalCount ?? 0,
          }}
          onPaginationChange={(pageNo: number, pageSize: number) => {
            setPageFilter({ pageNo, pageSize });
          }}
        />
      </div>
    </div>
  );
};

export default UsersDrawer;
