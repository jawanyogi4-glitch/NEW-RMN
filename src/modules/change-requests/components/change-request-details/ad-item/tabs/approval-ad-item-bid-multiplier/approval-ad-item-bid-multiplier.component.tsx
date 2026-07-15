import { carterColors, Typography } from 'shyftlabs-dsl';
import { ChangeRequestItemMapping } from '@/modules/change-requests/provider/change-request-details.provider';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import { BidMultiplierApprovalRow } from '@/modules/change-requests/helpers/bid-multiplier-change-request.helper';
import { CheckIcon, CloseIcon } from '@/lib/icons';
import styles from './approval-ad-item-bid-multiplier.module.scss';

interface IApprovalAdItemBidMultiplier extends ChangeRequestItemMapping {}

const formatMultiplier = (value: number) => `${value}x`;

const SOURCE_CHIP_CLASS: Record<BidMultiplierApprovalRow['source'], string> = {
  KEYWORD: styles.chip_keyword,
  CATEGORY: styles.chip_category,
};

const TYPE_CHIP_CLASS: Record<BidMultiplierApprovalRow['matchingType'], string> = {
  AD_ITEM: styles.chip_ad_item,
  CREATIVE: styles.chip_creative,
};

const SOURCE_LABEL: Record<BidMultiplierApprovalRow['source'], string> = {
  KEYWORD: 'Keyword',
  CATEGORY: 'Category',
};

const TYPE_LABEL: Record<BidMultiplierApprovalRow['matchingType'], string> = {
  AD_ITEM: 'Ad item',
  CREATIVE: 'Creatives',
};

const ApprovalAdItemBidMultiplier: React.FC<IApprovalAdItemBidMultiplier> = ({ id, name }) => {
  const { isArchived, getBidMultiplierRowsForAdItem, updateLeafApproval, isLeafInStatus } =
    useChangeRequestDetailsHelper();

  const rows = getBidMultiplierRowsForAdItem(Number(id));

  if (!rows.length) {
    return (
      <Typography variant="body-regular" color={carterColors['text-700']}>
        No bid multiplier changes found for {name ?? `Ad Item ${id}`}.
      </Typography>
    );
  }

  return (
    <div className={styles.container}>
      <div className={`${styles.row} ${styles.header_row}`}>
        <Typography variant="caption-semibold" color={carterColors['text-700']}>
          Name
        </Typography>
        <Typography variant="caption-semibold" color={carterColors['text-700']}>
          Source
        </Typography>
        <Typography variant="caption-semibold" color={carterColors['text-700']}>
          C. ID
        </Typography>
        <Typography variant="caption-semibold" color={carterColors['text-700']}>
          Creative Name
        </Typography>
        <Typography variant="caption-semibold" color={carterColors['text-700']}>
          Type
        </Typography>
        <Typography variant="caption-semibold" color={carterColors['text-700']}>
          Bid Multi
        </Typography>
        {!isArchived && <span className={styles.actions_header} />}
      </div>
      {rows.map(row => (
        <div className={styles.row} key={row.rowKey}>
          <Typography variant="body-regular" color={carterColors['text-900']}>
            {row.name}
          </Typography>
          <span className={`${styles.chip} ${SOURCE_CHIP_CLASS[row.source]}`}>{SOURCE_LABEL[row.source]}</span>
          <Typography variant="body-regular" color={carterColors['text-800']}>
            {row.creativeId ?? '—'}
          </Typography>
          <Typography variant="body-regular" color={carterColors['text-800']}>
            {row.creativeName ?? '—'}
          </Typography>
          <span className={`${styles.chip} ${TYPE_CHIP_CLASS[row.matchingType]}`}>{TYPE_LABEL[row.matchingType]}</span>
          <div className={styles.bid_multi_cell}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              {formatMultiplier(row.newBidMultiplier)}
            </Typography>
            {row.oldBidMultiplier !== row.newBidMultiplier && (
              <span className={styles.old_bid_multi}>
                <Typography variant="body-regular" color={carterColors['red-500']}>
                  {formatMultiplier(row.oldBidMultiplier)}
                </Typography>
              </span>
            )}
          </div>
          {!isArchived && (
            <div className={styles.action_container}>
              <button
                type="button"
                className={styles.approve_button}
                data-selected={isLeafInStatus(row.opId, true)}
                aria-label="Approve"
                onClick={() => updateLeafApproval(row.opId, true)}
              >
                <CheckIcon />
              </button>
              <button
                type="button"
                className={styles.reject_button}
                data-selected={isLeafInStatus(row.opId, false)}
                aria-label="Reject"
                onClick={() => updateLeafApproval(row.opId, false)}
              >
                <CloseIcon />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default ApprovalAdItemBidMultiplier;
