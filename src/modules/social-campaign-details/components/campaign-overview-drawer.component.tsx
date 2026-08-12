import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Typography,
  carterColors,
  DataTable,
  SearchInput,
  PriorityFilters,
  StatusChip,
  ColumnDef,
  ColumnToggle,
} from 'shyftlabs-dsl';
import { X } from 'lucide-react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { OffsiteAdItem } from 'types';
import { Drawer } from '@/lib/material-ui';
import SocialChannel from '@/components/social-channel/social-channel.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';

import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { DATE_FORMAT } from '@/common/constants';
import { budgetDivideByHundred } from '@/common/social.helper';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import ROUTES from '@/common/routes';
import { LabelToolTip } from '@/components/tooltip';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import { isOffsiteEditDisabled, shouldShowOffsiteEditButton } from '../helpers/channel-edit.helper';
import { getCampaignAdItemsColumns } from '../helpers/campaign-overview.helper';
import styles from '../styles/campaign-overview-drawer.module.scss';
import AdItemDrawer from './ad-item-drawer.component';

interface ICampaignOverviewDrawerProps {
  open: boolean;
  onClose: () => void;
  /** Offsite / DSP campaign link id (row id) for API and ad-item context */
  campaignId: string;
  /** Unified parent campaign id for return navigation after offsite edit */
  unifiedCampaignId?: string;
  configData?: any;
  isActionable?: boolean;
  onAdItemClick?: (id: string, campaignId?: string, campaignName?: string) => void;
}

const campaignService = new UnifiedCampaignService();
const adItemService = new UnifiedAdItemService();

const CampaignOverviewDrawer: React.FC<ICampaignOverviewDrawerProps> = ({
  open,
  onClose,
  isActionable,
  campaignId,
  unifiedCampaignId,
  configData,
  onAdItemClick,
}) => {
  const router = useRouter();
  const [selectedAdItemId, setSelectedAdItemId] = useState<string>('');
  const [adItemDrawerOpen, setAdItemDrawerOpen] = useState(false);
  const { enableColumnHiding: enableColumnHidingFromConfig } = useConfigs();
  const isColumnHidingEnabled = enableColumnHidingFromConfig !== false;
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const [filterResetKey, setFilterResetKey] = useState(0);
  const [tableState, setTableState] = useState({
    pageNo: 1,
    pageSize: 10,
    sortBy: 'dspChannel',
    sortType: '-' as '+' | '-',
    search: '',
    filters: {} as Record<string, any>,
  });

  useEffect(() => {
    if (!open) {
      setTableState({ pageNo: 1, pageSize: 10, sortBy: 'dspChannel', sortType: '-', search: '', filters: {} });
      setFilterResetKey(k => k + 1);
      handleColumnVisibilityChange({});
    }
  }, [open]);
  const { data: campaignData } = useSWR(open && campaignId ? ['campaign', campaignId] : null, () =>
    campaignService.getOffsiteCampaignById({ id: parseInt(campaignId, 10) }),
  );

  const {
    data: adItemsResponse,
    isLoading: isLoadingAdItems,
    isValidating: isAdItemsValidating,
  } = useSWR(open && campaignId ? ['ad-items', campaignId, tableState] : null, async () => {
    const filters = {
      campaignLinkId: campaignId,
      adTypes: tableState.filters.adType?.value ? [tableState.filters.adType.value] : undefined,
      search: tableState.search || undefined,
    };

    return adItemService.getOffsiteAdItems({
      page: tableState.pageNo,
      pageSize: tableState.pageSize,
      filters,
      sort: `${tableState.sortType}${tableState.sortBy}`,
    });
  });

  const handleTableChange = useCallback((pageNo: number, pageSize: number, sort: any) => {
    setTableState(prev => ({
      ...prev,
      pageNo,
      pageSize,
      sortBy: sort?.[0]?.id || prev.sortBy,
      sortType: sort?.[0]?.desc ? '-' : '+',
    }));
  }, []);

  const handleSearch = useCallback((search: string) => {
    setTableState(prev => ({ ...prev, search, pageNo: 1 }));
  }, []);

  const handleFilterChange = useCallback((key: string, value: any) => {
    setTableState(prev => ({
      ...prev,
      filters: { ...prev.filters, [key]: value || undefined },
      pageNo: 1,
    }));
  }, []);

  const handleAdItemClick = useCallback(
    (id: string) => {
      if (onAdItemClick) {
        onAdItemClick(id, campaignId, campaignData?.name ?? undefined);
      } else {
        setSelectedAdItemId(id);
        setAdItemDrawerOpen(true);
      }
    },
    [onAdItemClick, campaignId, campaignData?.name],
  );

  const handleEditCampaign = () => {
    const unifiedId = unifiedCampaignId ?? (router.query.id as string);
    router.push({
      pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_OFFSITE_EDIT,
      query: { documentId: campaignData?.documentId, unifiedCampaignId: unifiedId },
    });
  };

  const columns = useMemo(() => getCampaignAdItemsColumns(handleAdItemClick), [handleAdItemClick]) as ColumnDef<
    OffsiteAdItem | null,
    any
  >[];

  const infoFields = useMemo(
    () => [
      // { label: 'Advertiser', value: 'Default Advertiser', isBold: true },
      { label: 'Total budget:', value: campaignData?.totalBudget, isNumeric: true },
      { label: 'Remaining budget:', value: campaignData?.remainingBudget, isNumeric: true },
      { label: 'Status', value: campaignData?.status, isStatus: true },
      { label: 'Start Date', value: campaignData?.startDate, isDate: true },
      { label: 'End Date', value: campaignData?.endDate, isDate: true },
    ],
    [campaignData],
  );

  const filterConfigs = useMemo(
    () => [
      {
        key: 'adType',
        options: getUnifiedFieldsAndValues(configData, 'ad_type').map(i => ({
          label: i.label,
          value: typeof i.value === 'string' ? i.value.toUpperCase() : i.value,
        })),
        placeholder: 'Ad Type',
      },
    ],
    [configData],
  );

  const hasActiveFilters = Boolean(tableState.search || tableState.filters.adType);

  const adItemsFallback = useMemo(
    () => ({
      title: hasActiveFilters ? 'No matching ad items' : 'No ad items found',
      description: hasActiveFilters
        ? 'Try adjusting your search or filters to see ad items for this campaign.'
        : 'This campaign does not have any ad items yet.',
    }),
    [hasActiveFilters],
  );

  return (
    <>
      <Drawer anchor="right" onClose={onClose} open={open} sx={{ '& .MuiDrawer-paper': drawerStyle }}>
        <div className={styles.drawer_container}>
          <header className={styles.header}>
            <div className={styles.header_left}>
              <SocialChannel logoUrl={campaignData?.dspLogoUrl as string} />
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                {campaignData?.dspChannelName || 'Campaign'} Overview
              </Typography>
            </div>
            <button className={styles.close_button} onClick={onClose}>
              <X size={20} color={carterColors['brand-600']} />
            </button>
          </header>

          <main className={styles.body}>
            <section className={styles.campaign_info}>
              <div className={styles.campaign_name_section}>
                <LabelToolTip
                  label={campaignData?.name || 'DSP Campaign name'}
                  labelClassName={styles.campaign_name_label}
                  trimLength={60}
                />
                <div className={styles.action_buttons}>
                  {shouldShowOffsiteEditButton(campaignData, isActionable) && (
                    <Button
                      label="Edit Campaign"
                      variant="tertiary"
                      size="small"
                      disabled={isOffsiteEditDisabled(campaignData)}
                      onClick={handleEditCampaign}
                    />
                  )}
                </div>
              </div>

              <div className={styles.info_grid}>
                {infoFields.map(field => (
                  <div key={field.label} className={styles.info_item}>
                    <Typography variant="body-medium" color={carterColors['text-600']} fontSize="sm">
                      {field.label}
                    </Typography>
                    <InfoValue item={field} />
                  </div>
                ))}
              </div>
            </section>

            {/* Table Section */}
            <section className={styles.ad_items_section}>
              <Typography
                variant="subtitle-bold"
                color={carterColors['text-900']}
                fontSize="lg"
                verticalPadding="16px"
                horizontalPadding="24px"
              >
                Ad Items
              </Typography>

              <div className={styles.filters_container}>
                <div className={styles.filters_inputs}>
                  <SearchInput
                    key={`search-${filterResetKey}`}
                    placeholder="Search ad items"
                    initialValue={tableState.search}
                    onSearch={handleSearch}
                  />
                  {filterConfigs.map(cfg => (
                    <PriorityFilters
                      key={`${cfg.key}-${filterResetKey}`}
                      mode="single"
                      options={cfg.options}
                      placeholder={cfg.placeholder}
                      initialValue={tableState.filters[cfg.key]}
                      onChange={(val: any) => handleFilterChange(cfg.key, val)}
                    />
                  ))}
                </div>
                <ColumnToggle
                  columns={columns}
                  enableColumnHiding={isColumnHidingEnabled}
                  columnVisibility={columnVisibility}
                  onColumnVisibilityChange={handleColumnVisibilityChange}
                />
              </div>

              <div className={styles.table_wrapper}>
                <DataTable
                  columns={columns as any}
                  data={adItemsResponse?.content?.filter(Boolean) ?? []}
                  loading={isLoadingAdItems || isAdItemsValidating}
                  columnVisibility={columnVisibility}
                  onColumnVisibilityChange={handleColumnVisibilityChange}
                  enableColumnHiding={isColumnHidingEnabled}
                  fallback={adItemsFallback}
                  pagination={{
                    pageNo: tableState.pageNo,
                    pageSize: tableState.pageSize,
                    totalCount: adItemsResponse?.totalCount || 0,
                    sort: [{ id: tableState.sortBy, desc: tableState.sortType === '-' }],
                  }}
                  onPaginationChange={handleTableChange}
                />
              </div>
            </section>
          </main>
        </div>
      </Drawer>

      <AdItemDrawer
        open={adItemDrawerOpen}
        onClose={() => setAdItemDrawerOpen(false)}
        adItemId={selectedAdItemId}
        campaignId={campaignId}
        unifiedCampaignId={unifiedCampaignId}
        campaignName={campaignData?.name || '--'}
        onCampaignClick={() => setAdItemDrawerOpen(false)}
        isActionable={isActionable}
      />
    </>
  );
};

const InfoValue = ({ item }: { item: any }) => {
  if (item.isStatus) return <StatusChip label={item.value || ''} />;

  if (item.isNumeric)
    return (
      <Typography variant="body-semibold" color={carterColors['text-900']}>
        <NumericHelper value={budgetDivideByHundred(item.value || 0)} config={{ trimTo: 2 }} showTooltip />
      </Typography>
    );

  if (item.isDate)
    return (
      <DateTime
        date={item.value}
        dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
        dateStyle={{ variant: 'body-strong', color: carterColors['text-900'] }}
      />
    );

  return (
    <Typography variant="body-semibold" color={carterColors['text-900']}>
      {item.value}
    </Typography>
  );
};

const drawerStyle = {
  zIndex: 1300,
  borderRadius: 2,
  mx: 2,
  mt: 2,
  mb: 2,
  height: 'calc(100vh - 32px)',
  maxHeight: 'calc(100vh - 32px)',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box' as const,
};

export default CampaignOverviewDrawer;
