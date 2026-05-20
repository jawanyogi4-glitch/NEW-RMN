import { useState } from 'react';
import { Badge, carterColors, Typography } from 'shyftlabs-dsl';
import { CheckSquareIcon } from '@/lib/icons';
import styles from './recommendations-tab.module.scss';

const RecommendationTab = () => {
  const [checkedState, setCheckedState] = useState<Record<'auto' | 'channel' | 'unified', boolean>>({
    auto: false,
    unified: false,
    channel: false,
  });

  const handleCheckChange = (key: 'auto' | 'channel' | 'unified') => {
    setCheckedState(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const isChecked = (key: 'auto' | 'channel' | 'unified') => checkedState[key];

  return (
    <div className={styles.container}>
      <div className={styles.controls_wrapper}>
        <Typography variant="body-semibold" color={carterColors['text-500']}>
          Controls
        </Typography>

        <div className={styles.actions_container}>
          <button onClick={() => handleCheckChange('auto')} data-checked={isChecked('auto')}>
            <Typography>Auto-Update recommendations</Typography>
            {isChecked('auto') && (
              <Badge
                backgroundColor={carterColors['brand-500']}
                label="On"
                customStyle={{ name: '', styles: 'padding: 4px' }}
              />
            )}
          </button>

          <button onClick={() => handleCheckChange('channel')} data-checked={isChecked('channel')}>
            <Typography>Restrict budget across channels</Typography>
            {isChecked('channel') && (
              <Badge
                backgroundColor={carterColors['yellow-700']}
                label="Locked"
                customStyle={{ name: '', styles: 'padding: 4px' }}
              />
            )}
          </button>

          <button onClick={() => handleCheckChange('unified')} data-checked={isChecked('unified')}>
            <Typography>Restrict budget across unified ad items</Typography>
            {isChecked('unified') && (
              <Badge
                backgroundColor={carterColors['red-700']}
                label="Critical"
                customStyle={{ name: '', styles: 'padding: 4px' }}
              />
            )}
          </button>
        </div>
      </div>

      <div className={styles.body_container}>
        <CheckSquareIcon color={carterColors['green-500']} />
        <Typography textAlign="center" variant="body-large-semibold">
          No New Recommendations
        </Typography>
      </div>
    </div>
  );
};

export default RecommendationTab;
