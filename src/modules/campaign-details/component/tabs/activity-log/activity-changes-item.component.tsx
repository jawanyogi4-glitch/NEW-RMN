import { ActivityLog } from 'types';
import { useState } from 'react';
import { Button } from 'shyftlabs-dsl';
import styles from '../../../styles/components/tabs/activity-log.module.scss';
import { getActivityChanges } from '../../../helper/activity-log.helper';

interface IActivityDescription {
  activity: ActivityLog;
}

const ActivityChangesItem: React.FC<IActivityDescription> = (props: IActivityDescription) => {
  const { activity } = props;

  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const finalChanges = getActivityChanges(activity);

  const changesToDisplay = isExpanded ? finalChanges : finalChanges.slice(0, 3);

  return (
    <div className={styles.description_container}>
      <ul>
        {changesToDisplay.map((item, index) => (
          <li key={index} className={styles.wrap_text}>
            {item}
          </li>
        ))}
      </ul>
      {finalChanges.length > 3 && (
        <Button
          label={isExpanded ? 'Show less' : 'Show more'}
          variant="text-only"
          size="small"
          onClick={() => setIsExpanded(prev => !prev)}
        />
      )}
    </div>
  );
};

export default ActivityChangesItem;
