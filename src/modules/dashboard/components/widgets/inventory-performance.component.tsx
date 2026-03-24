import { carterColors, DataTable, PriorityFilters, Typography } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { InventoryPerformanceResponse } from 'types';
import DashboardService from '@/services/dashboard/dashboard.service';
import { DATE_FORMAT } from '@/common/constants';
import useDateParser from '@/common/hooks/data-parser.hook';
import { SelectList } from '@/types/common';
import { useDashboardContext } from '../../context/dashboard.context';
import styles from '../../styles/components/widgets/inventory-performance.module.scss';
import { getInventoryPerformanceColumns } from '../../helper/dashboard-columns.helper';
import { InventoryPerformanceHelper } from '../../helper/inventory-performance.helper';
import GraphLegend from '../common/graph-legend.component';
import InventoryChart from '../charts/inventory-chart.component';

const InventoryPerformance = () => {
  const dashboardService = useMemo(() => new DashboardService(), []);
  const { dates } = useDashboardContext();
  const { getParsedDate } = useDateParser();
  const [activeInventory, setActiveInventory] = useState<Array<SelectList>>([]);

  const { data, isLoading, isValidating } = useSWR({ key: 'topInventory', ...dates }, payload =>
    dashboardService.getTopInventory(
      {
        filters: {
          dashboardFromDate: payload.startDate.format(DATE_FORMAT.DEFAULT),
          dashboardToDate: payload.endDate.format(DATE_FORMAT.DEFAULT),
        },
      },
      { silent: true },
    ),
  );

  const tableData = InventoryPerformanceHelper.transformInventoryDataToTable(
    data?.dashboardInventoryPerformance as InventoryPerformanceResponse,
  );

  const chartData = InventoryPerformanceHelper.transformInventoryDataToGraph(
    data?.dashboardInventoryPerformance as InventoryPerformanceResponse,
    dates,
    getParsedDate,
    activeInventory,
  );

  const legends = InventoryPerformanceHelper.getLegends(activeInventory);

  const columns = getInventoryPerformanceColumns();

  return (
    <div className={styles.container}>
      <div className={styles.graph_container}>
        <div className={styles.header_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Inventory Graph
          </Typography>
          <PriorityFilters
            hideIcon
            placeholder="Slot Type"
            fallback="All Slot Types"
            mode="multiple"
            onChange={setActiveInventory}
            options={InventoryPerformanceHelper.SLOT_TYPE_FILTER}
          />
        </div>
        <div className={styles.legends_container}>
          {legends.map(({ key, ...item }) => (
            <GraphLegend key={key} {...item} />
          ))}
        </div>
        <InventoryChart data={chartData} activeInventory={activeInventory} />
      </div>
      <div className={styles.table_container}>
        <DataTable
          hidePagination
          loading={isLoading || isValidating}
          skeletonLength={tableData.length}
          enableColumnHiding={false}
          data={tableData}
          columns={columns}
          fixedColumns={{ left: 1, right: 0 }}
        />
      </div>
    </div>
  );
};

export default InventoryPerformance;
