import React, { useMemo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useQueryHelper } from '@/common/query-helper.hook';
import YieldService from '@/services/yield/yield.service';
import { showAlert, showDialog } from '@/redux/actions';
import { LabelToolTip } from '@/components/tooltip';
import SSPTile from '../sspTile/sspTile.component';
import styles from './ssp-listing.module.scss';

const SSPListingComponent = (props: any) => {
  const { selectedSSP, setSelectedSSP } = props;
  const { getQueriesForAPI } = useQueryHelper();
  const yieldService = useMemo(() => new YieldService(), []);

  const filters = getQueriesForAPI([
    { key: 'page', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'sort', defaultValue: '+createdAt' },
  ] as const);

  const { data, mutate } = useSWR('getSSPList', () =>
    yieldService.getAllSSPs({
      page: Number(filters.page),
      pageSize: Number(filters.pageSize),
      sort: filters.sort,
    }),
  );

  const onStatusClick = async (row: any, status: string) => {
    const title = `${status} Supply Side Platform`;
    showDialog({
      title,
      variant: 'warning',
      description: (
        <Typography>
          This action will {status}
          <strong>
            {
              <LabelToolTip
                buttonProps={{
                  style: { color: carterColors['links-blue'] },
                }}
                label={row?.name}
              />
            }
          </strong>{' '}
          Supply Side Platform Are you sure you would like to proceed?
        </Typography>
      ),
      confirmButtonProps: {
        label: `Yes, ${status}`,
        onClick: () => {
          yieldService
            .updateSSPStatus({ id: row.id, status })
            .then(resp => {
              if (resp?.updateSupplySidePlatformStatus.id) {
                mutate();
                showAlert({
                  title: 'Supply Side Platform status updated successfully',
                  variant: 'success',
                });
              }
            })
            .catch(err => {
              console.error(err);
            });
        },
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  return (
    <div className={styles.queryContainer}>
      <div className={styles.listHeader}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Supply Side Platforms
        </Typography>
        <Typography>SSP to be Integrated *.</Typography>
      </div>
      <div className={styles.sspWrapper}>
        {data?.content?.map(item => (
          <SSPTile
            item={item}
            isSelected={selectedSSP === item.id}
            setSelectedSSP={setSelectedSSP}
            onStatusClick={onStatusClick}
          />
        ))}
      </div>
    </div>
  );
};

export default SSPListingComponent;
