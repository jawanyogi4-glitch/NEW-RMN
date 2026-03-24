import React from 'react';
import { Typography } from 'shyftlabs-dsl';
import styles from '../../styles/ad-item-tabs/linked-social-ad-items.module.scss';

const LinkedSocialCreativeCardComponent = ({
  cardData = [],
  // onPaginationChange,
  //  pagination
  totalCount,
}: any) => {
  return (
    <div>
      <div className={styles.found_section}>
        <div>Creatives Found: {totalCount}</div>
      </div>
      <div className={styles.card_container}>
        {cardData.map((data: any) => (
          <div key={data.id} className={styles.card_item}>
            <div className={styles.card_header}>
              <div className={styles.header_section}>
                <div className={styles.header_image}>
                  <img src={data.logoUrl || '/logo.png'} alt='Creative' />
                </div>
                <div className={styles.header_content_wrap}>
                  <Typography>{data.id}</Typography>
                  <Typography>{data.name}</Typography>
                  <Typography>{data.status}</Typography>
                  <Typography>{data.sizeType}</Typography>
                </div>
              </div>
            </div>

            <div className={styles.card_body}>
              <div className={styles.body_heading}>Performance</div>
              <div className={styles.body_container}>
                <div className={styles.data_wrap}>
                  <Typography>Ad Revenue</Typography>
                  <Typography>$0</Typography>
                </div>
                <div className={styles.data_wrap}>
                  <Typography>Overall Ad Spent</Typography>
                  <Typography>$0</Typography>
                </div>
                <div className={styles.data_wrap}>
                  <Typography>Impressions</Typography>
                  <Typography>--</Typography>
                </div>
                <div className={styles.data_wrap}>
                  <Typography>Clicks</Typography>
                  <Typography>--</Typography>
                </div>
                <div className={styles.data_wrap}>
                  <Typography>CTR</Typography>
                  <Typography>0%</Typography>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* enable it once use this component and get it from DSL */}
      {/* <CardPagination totalRows={totalCount} pagination={pagination} onPaginationChange={onPaginationChange} /> */}
    </div>
  );
};

export default LinkedSocialCreativeCardComponent;
