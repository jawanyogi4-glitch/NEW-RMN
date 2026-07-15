import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from '../styles/campaign-optimisations-tab.module.scss';

const InfoBanner = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.info_banner}>
      <div className={styles.info_banner_row}>
        <Info size={16} color={carterColors['brand-600']} style={{ flexShrink: 0 }} />
        <div className={styles.info_banner_text}>
          <Typography variant="caption-medium" color={carterColors['text-700']}>
            Ad items and creatives are benchmarked against global placement targets — CTR, CPM, ROAS, CPC and Win Rate.
            Carter flags items whose live metrics fall beyond the threshold and proposes ranked fixes.
            {open && (
              <>
                {' '}
                Each recommendation shows a severity (how urgent the problem is), an action risk (how safe the change is),
                and a projected impact. Applying a change updates pacing within ~48h.
              </>
            )}
          </Typography>
        </div>
        <button type="button" className={styles.info_banner_toggle} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : 'How this works'}
        </button>
      </div>
    </div>
  );
};

export default InfoBanner;
