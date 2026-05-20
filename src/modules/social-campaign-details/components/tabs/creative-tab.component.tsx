import React, { useMemo } from 'react';
import {
  ColumnDef,
  ColumnToggle,
  DataTable,
  SearchInput,
  PriorityFilters,
  Typography,
  StatusChip,
  carterColors,
} from 'shyftlabs-dsl';
import useSWR from 'swr';
import { OffsiteCreative } from 'types';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import SocialCreativeCarousel from '@/modules/social-campaign-forms/creative/components/social-creative-carousel.component';
import styles from '../../styles/ad-item-drawer.module.scss';

interface ICreativesTabProps {
  creativesColumns: ColumnDef<OffsiteCreative, any>[];
  creativesData: OffsiteCreative[];
  filteredTotalCount: number;
  filters: {
    pageNo: number;
    pageSize: number;
    sortBy: string;
    sortType: '+' | '-';
    search: string;
  };
  filterConfigs: any[];
  onSearch: (search: string) => void;
  onFilterChange: (key: string, value: any) => void;
  onTableChange: (pageNo: number, pageSize: number, sort: any) => void;
  loading?: boolean;
  onCreativeSelect: (creativeId: string) => void;
  selectedCreativeId: string;
}

const creativeService = new UnifiedCreativeService();

const CreativeOverviewTab: React.FC<ICreativesTabProps> = props => {
  const {
    creativesColumns,
    creativesData,
    filteredTotalCount,
    filters,
    filterConfigs,
    onSearch,
    onFilterChange,
    onTableChange,
    loading = false,
    selectedCreativeId,
  } = props;

  const { enableColumnHiding: enableColumnHidingFromConfig } = useConfigs();
  const isColumnHidingEnabled = enableColumnHidingFromConfig !== false;
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const { data: selectedCreative, isLoading: _isLoadingCreative } = useSWR(
    selectedCreativeId ? ['offsite-creative-detail', selectedCreativeId] : null,
    () => creativeService.getOffsiteCreativeById({ id: parseInt(selectedCreativeId, 10) }),
  );

  const carouselImages = useMemo(() => {
    if (!selectedCreative?.placementAssets) return [];
    return selectedCreative.placementAssets.map(asset => asset?.assetUrl).filter(Boolean) as string[];
  }, [selectedCreative]);

  const selectedPlacements = useMemo(() => {
    if (!selectedCreative?.placementAssets) return [];
    return selectedCreative.placementAssets.map(asset => asset?.placementId).filter(Boolean) as string[];
  }, [selectedCreative]);

  const creativeDetailsFields = useMemo(() => {
    if (!selectedCreative) return [];
    return [
      {
        key: 'name',
        label: 'Creative Name',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {selectedCreative.name || '--'}
          </Typography>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        value: <StatusChip label={selectedCreative.status || ''} />,
      },
      {
        key: 'ad_type',
        label: 'Ad Type',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {selectedCreative.adType || '--'}
          </Typography>
        ),
      },
      {
        key: 'size',
        label: 'Size',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {selectedCreative.size?.join(', ') || '--'}
          </Typography>
        ),
      },
      {
        key: 'destination_url',
        label: 'Destination URL',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {selectedCreative.destinationUrl || '--'}
          </Typography>
        ),
      },
      {
        key: 'cta',
        label: 'Call to Action',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {selectedCreative.callToAction || '--'}
          </Typography>
        ),
      },
      {
        key: 'impressions',
        label: 'Impressions',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper value={selectedCreative.impressions || 0} mode="none" showTooltip />
          </Typography>
        ),
      },
      {
        key: 'clicks',
        label: 'Clicks',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper value={selectedCreative.clicks || 0} mode="none" showTooltip />
          </Typography>
        ),
      },
      {
        key: 'ctr',
        label: 'CTR',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper value={selectedCreative.ctr || 0} mode="percentage" showTooltip />
          </Typography>
        ),
      },
      {
        key: 'spend',
        label: 'Spend',
        value: (
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            <NumericHelper
              value={budgetDivideByHundred(selectedCreative.spend || 0)}
              config={{ trimTo: 2 }}
              showTooltip
            />
          </Typography>
        ),
      },
      {
        key: 'last_synced',
        label: 'Last Synced',
        value: (
          <DateTime
            date={selectedCreative.lastSyncedAt || undefined}
            hideTime
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            dateStyle={{
              variant: 'body-semibold',
              color: carterColors['text-900'],
            }}
          />
        ),
      },
    ];
  }, [selectedCreative]);

  return (
    <div className={styles.creative_tab}>
      {/* Filters Section */}
      <div className={styles.filters}>
        <div className={styles.filters_inputs}>
          <SearchInput
            placeholder="Search for creatives"
            initialValue={filters.search}
            onSearch={onSearch}
            style={{ flex: '1 1 200px', minWidth: '200px' }}
          />
          {filterConfigs.map((config, index) => {
            const filterValue = filters[config.key as keyof typeof filters];
            const initialValue = typeof filterValue === 'object' ? filterValue : undefined;
            return (
              <PriorityFilters
                key={index}
                mode="single"
                options={config.options}
                placeholder={config.placeholder}
                initialValue={initialValue}
                isOptionEqualToValue={(opt: any, value: any) => opt.value === value?.value}
                onChange={(selected: any) => onFilterChange(config.key, selected)}
              />
            );
          })}
        </div>
        <div className={styles.filters_tools}>
          <ColumnToggle
            columns={creativesColumns}
            enableColumnHiding={isColumnHidingEnabled}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
        </div>
      </div>

      {/* Table */}
      <div className={styles.table_container}>
        <DataTable
          columns={creativesColumns}
          data={creativesData}
          loading={loading}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
          enableColumnHiding={isColumnHidingEnabled}
          pagination={{
            pageNo: filters.pageNo,
            pageSize: filters.pageSize,
            totalCount: filteredTotalCount,
            sort: [{ id: filters.sortBy, desc: filters.sortType === '-' }],
          }}
          onPaginationChange={onTableChange}
          // fallback={{
          //   title: 'No Creatives Found',
          //   description: 'There are no creatives for this ad item.',
          // }}
        />
      </div>

      <div>
        <div className={styles.section_header}>
          <Typography variant="body-large-semibold" color={carterColors['text-800']}>
            Preview
          </Typography>
          <Typography variant="body-medium" color={carterColors['text-600']}>
            Select thumbnail in table to preview details
          </Typography>
        </div>
        {selectedCreativeId && (
          <div className={styles.creative_details_section}>
            {selectedCreative ? (
              <>
                <div className={styles.creative_content}>
                  <div className={styles.creative_info_grid}>
                    {creativeDetailsFields.map(field => (
                      <div key={field.key} className={styles.info_item}>
                        <Typography variant="body-medium" color={carterColors['text-600']} fontSize="sm">
                          {field.label}
                        </Typography>
                        {field.value}
                      </div>
                    ))}
                  </div>
                  {carouselImages.length > 0 && (
                    <SocialCreativeCarousel
                      images={carouselImages}
                      selectedPlacements={selectedPlacements}
                      showIndicators={true}
                      showCounter={true}
                      format={
                        selectedCreative.adType?.toUpperCase() === 'VIDEO'
                          ? 'VIDEO'
                          : selectedCreative.adType?.toUpperCase() === 'AUDIO'
                            ? 'AUDIO'
                            : 'IMAGE'
                      }
                      adType={selectedCreative.adType || undefined}
                    />
                  )}
                </div>
              </>
            ) : (
              <div className={styles.error_container}>
                <Typography variant="body-regular" color={carterColors['text-700']}>
                  Failed to load creative details
                </Typography>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CreativeOverviewTab;
