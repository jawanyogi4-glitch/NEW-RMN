import { Typography, ColumnDef, createColumnHelper, Button, Tooltip } from 'shyftlabs-dsl';
import { Advertiser, ParentCompany } from 'types';
import { PlusIcon } from '@/lib/icons';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import {
  BrandSelectionOption,
  BrandSelectionType,
  BrandSelectionResult,
  ParentCompanyOption,
} from './brand-selection.types';
import styles from './brand-selection/brand-selection.module.scss';

// Helper function to convert brand selection to backend format
export const convertBrandSelectionToBackendFormat = (
  selectedItems: Array<BrandSelectionOption>,
): BrandSelectionResult => {
  if (selectedItems.length === 0) {
    return { advertiserAccess: [], selectionType: BrandSelectionType.Advertiser };
  }

  const firstItem = selectedItems[0];

  if (firstItem.type === BrandSelectionType.ParentCompany) {
    // Get all advertiser IDs from parent companies' advertiserMappings
    const advertiserIds: number[] = [];
    selectedItems.forEach(item => {
      const parentCompanyItem = item as ParentCompanyOption;
      if (parentCompanyItem.item.advertiserMappings) {
        parentCompanyItem.item.advertiserMappings.forEach(mapping => {
          advertiserIds.push(mapping.id);
        });
      }
    });

    return {
      advertiserAccess: Array.from(new Set(advertiserIds)), // Remove duplicates
      selectionType: BrandSelectionType.ParentCompany,
    };
  } else {
    // For advertisers, just use their IDs directly
    const advertiserIds = selectedItems.map(item => Number(item.id));
    return {
      advertiserAccess: advertiserIds,
      selectionType: BrandSelectionType.Advertiser,
    };
  }
};

// Helper function to check if selection types are mixed
export const hasValidSelection = (selectedItems: Array<BrandSelectionOption>): boolean => {
  if (selectedItems.length === 0) return true;

  const firstType = selectedItems[0].type;
  return selectedItems.every(item => item.type === firstType);
};

// Parent Company column helper
type ParentCompanyColumnOptions = {
  handleAddClick: (item: ParentCompany) => void;
  isAlreadyAdded: (item: ParentCompany) => boolean;
};

export const getParentCompanyColumns = ({ handleAddClick, isAlreadyAdded }: ParentCompanyColumnOptions) => {
  const columnHelper = createColumnHelper<ParentCompany>();
  const columns: ColumnDef<ParentCompany, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      enableSorting: false,
      header: 'Parent Name',
      cell: ({ getValue }) => <Typography trimLength={30}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('advertiserMappings', {
      enableSorting: false,
      header: 'Advertiser',
      cell: ({ getValue }) => {
        const advertisers = getValue() || [];
        if (advertisers.length === 0) {
          return <Typography>-</Typography>;
        }

        return <TableMoreItem options={advertisers} dataKey="name" />;
      },
    }),
    columnHelper.display({
      enableSorting: false,
      header: 'Add',
      cell: ({ row: { original: row } }) => (
        <Tooltip title={isAlreadyAdded(row) ? 'Parent Company already added' : undefined}>
          <span>
            <Button
              variant="tertiary"
              disabled={isAlreadyAdded(row)}
              icon={<PlusIcon />}
              size="small"
              onClick={() => handleAddClick(row)}
              data-testid="parent-company-add-button"
            />
          </span>
        </Tooltip>
      ),
    }),
  );

  return columns;
};

// Advertiser column helper
type AdvertiserColumnOptions = {
  handleAddClick: (item: Advertiser) => void;
  isAlreadyAdded: (item: Advertiser) => boolean;
};

export const getAdvertiserColumns = ({ handleAddClick, isAlreadyAdded }: AdvertiserColumnOptions) => {
  const columnHelper = createColumnHelper<Advertiser>();
  const columns: ColumnDef<Advertiser, any>[] = [];

  columns.push(
    columnHelper.accessor('name', {
      enableSorting: false,
      header: 'Advertiser Name',
      cell: ({ getValue }) => (
        <div className={styles.selected_table_name}>
          <Typography trimLength={30}>{getValue()}</Typography>
        </div>
      ),
    }),
    columnHelper.display({
      enableSorting: false,
      header: 'Add',
      cell: ({ row: { original: row } }) => (
        <Tooltip title={isAlreadyAdded(row) ? 'Advertiser already added' : undefined}>
          <span>
            <Button
              variant="tertiary"
              disabled={isAlreadyAdded(row)}
              icon={<PlusIcon />}
              size="small"
              onClick={() => handleAddClick(row)}
              data-testid="advertiser-add-button"
            />
          </span>
        </Tooltip>
      ),
    }),
  );

  return columns;
};
