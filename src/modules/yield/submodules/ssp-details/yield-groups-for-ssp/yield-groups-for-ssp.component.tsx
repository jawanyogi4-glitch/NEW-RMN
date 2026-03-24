import { ColumnToggle, DataTable, SearchInput } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import useYieldGroupsForSSPHelper from '@/modules/yield/ssp-helpers/yield-group-for-ssp.helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from './yield-groups-for-ssp.module.scss';

const YieldGroupsForSSP = () => {
  const { query } = useRouter();
  const { enableColumnHiding } = useConfigs();
  const { list, loading, columns, pagination, helpers } = useYieldGroupsForSSPHelper({ sspId: query.id as string });
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  return (
    <div className={styles.container}>
      <div className={styles.filter_container}>
        <SearchInput placeholder="Search for Yield Groups" onSearch={helpers.handleSearch} />
        <ColumnToggle
          enableColumnHiding={enableColumnHiding}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
          columns={columns}
        />
      </div>
      <DataTable
        loading={loading}
        data={list}
        columns={columns}
        pagination={pagination}
        enableColumnHiding={enableColumnHiding}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        onPaginationChange={helpers.handlePagination}
      />
    </div>
  );
};

export default YieldGroupsForSSP;
