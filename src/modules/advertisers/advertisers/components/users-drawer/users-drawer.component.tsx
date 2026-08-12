import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { carterColors, Table, Typography, type TablePaginationState } from 'carter-dsl';
import { Advertiser, SectionType, UserAdvanced } from 'types';
import UsersService from '@/services/users/users.service';
import { getSortBy } from '@/common/data-table.helper';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { userCompositionColumns } from '../../helper/advertiser-list.helper';
import styles from './users-drawer.module.scss';

interface IUsersDrawerProps {
  advertiser: Advertiser | null;
}

const UsersDrawer: React.FC<IUsersDrawerProps> = ({ advertiser }) => {
  const usersService = useMemo(() => new UsersService(), []);
  const advertiserId = advertiser?.id;
  const [pageFilter, setPageFilter] = useState({
    pageNo: 1,
    pageSize: 10,
    sortBy: 'name',
    sortType: '+',
  });
  const { platformScope } = useAccountFeatures();
  const columns = useMemo(() => userCompositionColumns({ platformScope }), [platformScope]);

  const { data, isLoading, isValidating } = useSWR(
    advertiserId
      ? {
          key: 'getAllUsersListAdvertiser',
          advertiserId,
          pageNo: pageFilter.pageNo,
          pageSize: pageFilter.pageSize,
          sortBy: pageFilter.sortBy,
          sortType: pageFilter.sortType,
        }
      : null,
    payload =>
      usersService.getAllUsers(
        {
          page: payload.pageNo,
          pageSize: payload.pageSize,
          filters: { advertiserId: payload.advertiserId, section: SectionType.User },
          sort: getSortBy(columns, payload.sortType, payload.sortBy, 'name'),
        },
        { silent: true },
      ),
  );

  const users = data?.data?.usersAdvanced;

  const handlePaginationChange = (next: TablePaginationState) => {
    setPageFilter(prev => ({
      pageNo: next.pageNo,
      pageSize: next.pageSize,
      sortBy: next.sort?.[0]?.id ?? prev.sortBy,
      sortType: next.sort?.[0] ? (next.sort[0].desc ? '-' : '+') : prev.sortType,
    }));
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.meta}>
          <Typography variant="body-strong" length={50}>
            {advertiser?.name}
          </Typography>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            Advertiser
          </Typography>
        </div>
        <Table
          columns={columns}
          loading={isLoading || isValidating}
          tableTitle={({ totalCount }) => (
            <Typography
              variant="body-medium"
              color={carterColors['text-tertiary']}
            >{`Users found: ${totalCount}`}</Typography>
          )}
          data={(users?.content as Array<UserAdvanced>) ?? []}
          pagination={{
            pageNo: Number(pageFilter.pageNo),
            pageSize: Number(pageFilter.pageSize),
            totalCount: users?.totalCount ?? 0,
            sort: [{ id: pageFilter.sortBy, desc: pageFilter.sortType === '-' }],
          }}
          onPaginationChange={handlePaginationChange}
        />
      </div>
    </div>
  );
};

export default UsersDrawer;
