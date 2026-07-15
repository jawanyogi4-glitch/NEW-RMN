import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, ButtonGroup, carterColors, CarterDrawer, DataTable, Typography } from 'shyftlabs-dsl';
import { UnifiedCreative } from 'types';
import { ChevronLeftIcon, ChevronRightIcon, LayoutGridIcon, LayoutListIcon } from '@/lib/icons';
import { useUnifiedCreativeList } from '@/modules/social-campaign-details/helpers/use-unified-creative-list.helper';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import UnifiedCreativeCard from './unified-creative-card/unified-creative-card.component';
import UnifiedCreativeDetailsDrawer from './unified-creative-details-drawer/unified-creative-details-drawer.component';
import styles from './unified-nested-creative-section.module.scss';

interface UnifiedNestedCreativeSectionProps {
  adItemId?: string;
  /** Controls the placement summary strip under each creative preview in the drawer. */
  showCreativePreviewPlacementBar?: boolean;
}

const UnifiedNestedCreativeSection: React.FC<UnifiedNestedCreativeSectionProps> = ({
  adItemId,
  showCreativePreviewPlacementBar = true,
}) => {
  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  const creativeId = useRef<string | null>(null);

  const onViewDetailsClick = (creative: UnifiedCreative) => {
    creativeId.current = creative.id;
    setIsDrawerVisible(true);
  };

  const handleDrawerClose = () => {
    creativeId.current = null;
    setIsDrawerVisible(false);
  };

  const { list, loading, columns, refreshList, setFilters, pagination, handlePaginationChange } =
    useUnifiedCreativeList({
      invokeAPI: !!adItemId,
      onViewDetailsClick,
    });

  const totalPages = useMemo(
    () => Math.ceil(pagination.totalCount / pagination.pageSize),
    [pagination.totalCount, pagination.pageSize],
  );

  useEffect(() => {
    if (adItemId) {
      setFilters(prev => ({
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          adItemId,
        },
      }));
    }
  }, [adItemId]);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-medium" color={carterColors['text-600']}>
          Creatives Overview
        </Typography>
        <ButtonGroup
          variant="segmented"
          buttons={[
            {
              icon: <LayoutListIcon />,
              label: 'list',
            },
            {
              icon: <LayoutGridIcon />,
              label: 'grid',
            },
          ]}
          initialActive={viewMode}
          onClick={value => setViewMode(value as 'grid' | 'list')}
        />
      </div>
      {list.length > 0 || loading ? (
        <div>
          {viewMode === 'list' ? (
            <DataTable
              columns={columns}
              hideFoundInfo
              data={list as UnifiedCreative[]}
              loading={loading}
              enableColumnHiding={false}
              skeletonLength={5}
              fallback={{
                title: 'No Creative',
                description: 'No creative found for this ad item.',
              }}
              pagination={pagination}
              onPaginationChange={handlePaginationChange}
              hidePagination
            />
          ) : (
            <div className={styles.grid_container}>
              {loading
                ? Array.from({ length: pagination.pageSize }).map((_, index) => (
                    <UnifiedCreativeCard key={`creative-skeleton-${index}`} loading />
                  ))
                : list.map(creative => (
                    <UnifiedCreativeCard
                      key={creative?.id}
                      refreshList={refreshList}
                      onViewDetailsClick={onViewDetailsClick}
                      creative={creative as UnifiedCreative}
                    />
                  ))}
            </div>
          )}
          {adItemId && pagination.totalCount > 0 && (
            <div className={styles.pagination_container}>
              <Typography variant="body-medium" color={carterColors['text-600']}>
                Page {pagination.pageNo} of {totalPages}
              </Typography>
              <Button
                icon={<ChevronLeftIcon />}
                size="small"
                variant="tertiary"
                className={styles.nav_button}
                disabled={pagination.pageNo <= 1}
                onClick={() =>
                  handlePaginationChange(Math.max(1, pagination.pageNo - 1), pagination.pageSize, pagination.sort)
                }
              />
              <Button
                icon={<ChevronRightIcon />}
                size="small"
                variant="tertiary"
                className={styles.nav_button}
                disabled={pagination.pageNo >= totalPages}
                onClick={() => handlePaginationChange(pagination.pageNo + 1, pagination.pageSize, pagination.sort)}
              />
            </div>
          )}
        </div>
      ) : (
        <div className={styles.no_content_container}>
          <NoDataPlaceholder title="No Creatives" description="No creatives found for this ad item." animated />
        </div>
      )}
      <CarterDrawer open={isDrawerVisible} onClose={handleDrawerClose} headerProps={{ title: 'Creative Preview' }}>
        <UnifiedCreativeDetailsDrawer
          creativeId={creativeId.current}
          showPreviewPlacementBar={showCreativePreviewPlacementBar}
        />
      </CarterDrawer>
    </div>
  );
};

export default UnifiedNestedCreativeSection;
