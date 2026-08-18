import { Advertiser, ParentCompany } from 'types';
import { Button, ColumnDef, createColumnHelper, OverflowList, Tooltip, Typography } from 'carter-dsl';
import { PlusIcon } from '@/lib/icons';
import {
  BrandSelectionOption,
  BrandSelectionResult,
  BrandSelectionType,
  ParentCompanyOption,
} from './user-brand-selection.types';

export const convertBrandSelectionToBackendFormat = (
  selectedItems: Array<BrandSelectionOption>,
): BrandSelectionResult => {
  if (selectedItems.length === 0) {
    return { advertiserAccess: [], selectionType: BrandSelectionType.Advertiser };
  }

  const firstItem = selectedItems[0];

  if (firstItem.type === BrandSelectionType.ParentCompany) {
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
      advertiserAccess: Array.from(new Set(advertiserIds)),
      selectionType: BrandSelectionType.ParentCompany,
    };
  }

  return {
    advertiserAccess: selectedItems.map(item => Number(item.id)),
    selectionType: BrandSelectionType.Advertiser,
  };
};

type ParentCompanyColumnOptions = {
  handleAddClick: (item: ParentCompany) => void;
  isAlreadyAdded: (item: ParentCompany) => boolean;
  disabled?: boolean;
  testId?: string;
};

export const getParentCompanyColumns = ({
  handleAddClick,
  isAlreadyAdded,
  disabled = false,
  testId = 'parent-company-selection',
}: ParentCompanyColumnOptions) => {
  const columnHelper = createColumnHelper<ParentCompany>();
  const columns: ColumnDef<ParentCompany, any>[] = [
    columnHelper.accessor('name', {
      enableSorting: true,
      header: 'Parent name',
      cell: ({ getValue }) => (
        <Typography variant="body-strong" length={30}>
          {getValue() ?? ''}
        </Typography>
      ),
    }),
    columnHelper.accessor('advertiserMappings', {
      enableSorting: false,
      header: 'Advertiser',
      cell: ({ row }) => {
        const advertisers = (row.original.advertiserMappings ?? []).filter(
          (item): item is { id: number; name: string } => Boolean(item && typeof item === 'object' && 'name' in item),
        );
        if (advertisers.length === 0) {
          return <Typography variant="body-default">-</Typography>;
        }
        return <OverflowList items={advertisers} getLabel={item => item.name ?? ''} variant="body-default" noWrap />;
      },
    }),
    columnHelper.display({
      id: 'add',
      enableSorting: false,
      header: 'Add',
      size: 20,
      cell: ({ row: { original: row } }) => {
        const alreadyAdded = isAlreadyAdded(row);
        return (
          <Tooltip title={alreadyAdded ? 'Parent Company already added' : undefined}>
            <span>
              <Button
                variant="secondary"
                size="small"
                disabled={disabled || alreadyAdded}
                startIcon={<PlusIcon size={16} />}
                onClick={() => handleAddClick(row)}
                data-testid={`${testId}-add-button`}
                aria-label="Add parent company"
              />
            </span>
          </Tooltip>
        );
      },
    }),
  ];

  return columns;
};

type AdvertiserColumnOptions = {
  handleAddClick: (item: Advertiser) => void;
  isAlreadyAdded: (item: Advertiser) => boolean;
  disabled?: boolean;
  testId?: string;
};

export const getAdvertiserColumns = ({
  handleAddClick,
  isAlreadyAdded,
  disabled = false,
  testId = 'advertiser-selection',
}: AdvertiserColumnOptions) => {
  const columnHelper = createColumnHelper<Advertiser>();
  const columns: ColumnDef<Advertiser, any>[] = [
    columnHelper.accessor('name', {
      enableSorting: true,
      header: 'Advertiser Name',
      cell: ({ getValue }) => (
        <Typography variant="body-strong" length={30}>
          {getValue() ?? ''}
        </Typography>
      ),
    }),
    columnHelper.display({
      id: 'add',
      enableSorting: false,
      header: 'Add',
      cell: ({ row: { original: row } }) => {
        const alreadyAdded = isAlreadyAdded(row);
        return (
          <Tooltip title={alreadyAdded ? 'Advertiser already added' : undefined}>
            <span>
              <Button
                variant="secondary"
                size="small"
                disabled={disabled || alreadyAdded}
                startIcon={<PlusIcon size={16} />}
                onClick={() => handleAddClick(row)}
                data-testid={`${testId}-add-button`}
                aria-label="Add advertiser"
              />
            </span>
          </Tooltip>
        );
      },
    }),
  ];

  return columns;
};
