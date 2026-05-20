import React, { useMemo } from 'react';
import { useQueryHelper } from '@/common/query-helper.hook';
import DynamicTableLayout from '@/layouts/details-page-layout/dynamic-table-layout';
import styles from '../styles/targeting-performance-tab-common.module.scss';
import { getCohortColumns } from '../helper/table.helper';

const CohortTableComponent = () => {
  const { getQueriesForAPI } = useQueryHelper();
  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'label' },
  ] as const);

  const columns = useMemo(() => getCohortColumns(), []);
  const tableData: never[] = [];
  const totalCount = 0;
  return (
    <div className={styles.table_container}>
      <DynamicTableLayout
        hideAction
        searchEnabled={false}
        searchPlaceholder=""
        filters={filters}
        columns={columns}
        data={tableData}
        totalCount={totalCount}
        // loading={isLoading || isValidating}
        tableFallback={{
          title: 'No Cohorts Found',
        }}
        defaultSort={{ sortBy: 'label', sortType: '+' }}
      />
    </div>
  );
};

export default CohortTableComponent;
