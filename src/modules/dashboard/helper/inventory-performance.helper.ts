import { InventoryPerformanceResponse, Maybe, SlotType } from 'types';
import { carterColors } from 'shyftlabs-dsl';
import { ChartDataPlotter } from '@/common/plotter-helper';
import { DateTimeType } from '@/lib/date-time-parser';
import { toTitleCase } from '@/common/helpers';
import { SelectList } from '@/types/common';

export type InventoryPerformanceTable = {
  label: string;
  cpm?: Maybe<number>;
  ctr?: Maybe<number>;
  request: number;
  avgAdItemBid?: Maybe<number>;
  fillRate?: Maybe<number>;
};

const transformInventoryDataToTable = (inventoryData: InventoryPerformanceResponse) => {
  const tableArr: Array<InventoryPerformanceTable> = [];
  if (inventoryData) {
    tableArr.push({
      label: 'All',
      cpm: inventoryData.all?.avgCPM,
      ctr: inventoryData.all?.ctr,
      request: inventoryData.all?.numOfAdsRequested,
      avgAdItemBid: inventoryData.all?.avgAdItemBid,
      fillRate: inventoryData.all?.fillRate,
    });

    tableArr.push({
      label: 'Display',
      cpm: inventoryData.display?.avgCPM,
      ctr: inventoryData.display?.ctr,
      request: inventoryData.display?.numOfAdsRequested,
      avgAdItemBid: inventoryData.display?.avgAdItemBid,
      fillRate: inventoryData.display?.fillRate,
    });

    tableArr.push({
      label: 'Product',
      cpm: inventoryData.product?.avgCPM,
      ctr: inventoryData.product?.ctr,
      request: inventoryData.product?.numOfAdsRequested,
      avgAdItemBid: inventoryData.product?.avgAdItemBid,
      fillRate: inventoryData.product?.fillRate,
    });

    tableArr.push({
      label: 'Native Fixed',
      cpm: inventoryData.nativeFixed?.avgCPM,
      ctr: inventoryData.nativeFixed?.ctr,
      request: inventoryData.nativeFixed?.numOfAdsRequested,
      avgAdItemBid: inventoryData.nativeFixed?.avgAdItemBid,
      fillRate: inventoryData.nativeFixed?.fillRate,
    });

    tableArr.push({
      label: 'Native Dynamic',
      cpm: inventoryData.nativeDynamic?.avgCPM,
      ctr: inventoryData.nativeDynamic?.ctr,
      request: inventoryData.nativeDynamic?.numOfAdsRequested,
      avgAdItemBid: inventoryData.nativeDynamic?.avgAdItemBid,
      fillRate: inventoryData.nativeDynamic?.fillRate,
    });

    tableArr.push({
      label: 'Video',
      cpm: inventoryData.video?.avgCPM,
      ctr: inventoryData.video?.ctr,
      request: inventoryData.video?.numOfAdsRequested,
      avgAdItemBid: inventoryData.video?.avgAdItemBid,
      fillRate: inventoryData.video?.fillRate,
    });
  }
  return tableArr;
};

const getLegends = (activeInventory?: Array<SelectList>) => {
  const baseLegends = [
    { key: 'all', title: 'All', color: carterColors.pink },
    { key: SlotType.Display, title: 'Display', color: carterColors.green },
    { key: SlotType.Product, title: 'Product', color: carterColors.yellow },
    { key: SlotType.Video, title: 'Video', color: carterColors['orange-700'] },
    { key: SlotType.NativeFixed, title: 'Native Fixed', color: carterColors['light-blue'] },
    { key: SlotType.NativeDynamic, title: 'Native Dynamic', color: carterColors.purple },
  ];
  if (activeInventory?.length) {
    return baseLegends.filter(item => activeInventory.some(activeItem => activeItem.value === item.key));
  }
  return baseLegends;
};

const transformInventoryDataToGraph = (
  inventory: InventoryPerformanceResponse,
  dates: Record<'startDate' | 'endDate', DateTimeType>,
  getParsedDate: any,
  activeInventory?: Array<SelectList>,
) => {
  let arr = [];
  if (inventory) {
    arr.push(
      { key: 'all', name: 'All', value: inventory.all?.currentPeriodValues },
      { key: SlotType.NativeFixed, name: 'Native Fixed', value: inventory.nativeFixed?.currentPeriodValues },
      { key: SlotType.NativeDynamic, name: 'Native Dynamic', value: inventory.nativeDynamic?.currentPeriodValues },
      { key: SlotType.Product, name: 'Product', value: inventory.product?.currentPeriodValues },
      { key: SlotType.Display, name: 'Display', value: inventory.display?.currentPeriodValues },
      { key: SlotType.Video, name: 'Video', value: inventory.video?.currentPeriodValues },
    );
  }

  if (activeInventory?.length) {
    arr = arr.filter(item => activeInventory.some(activeItem => activeItem.value === item.key));
  }

  return ChartDataPlotter(
    { startDate: dates.startDate.clone().toDate(), endDate: dates.endDate.clone().toDate() },
    arr as any,
    getParsedDate,
  );
};

const SLOT_TYPE_FILTER = [
  { label: toTitleCase(SlotType.Display), value: SlotType.Display },
  { label: toTitleCase(SlotType.Product), value: SlotType.Product },
  { label: toTitleCase(SlotType.Video), value: SlotType.Video },
  { label: toTitleCase(SlotType.NativeFixed), value: SlotType.NativeFixed },
  { label: toTitleCase(SlotType.NativeDynamic), value: SlotType.NativeDynamic },
];

export const InventoryPerformanceHelper = {
  transformInventoryDataToTable,
  transformInventoryDataToGraph,
  getLegends,
  SLOT_TYPE_FILTER,
};
