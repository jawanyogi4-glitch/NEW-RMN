import { carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { StatusType } from 'types';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { Trash2Icon } from '@/lib/icons';
import { AdItemUnitType } from '@/common/constants';
import { toTitleCase } from '@/common/helpers';
import styles from '../../../styles/sections/common/ad-unit-placement-result.module.scss';
import { PageAdUnitOption } from '../../../helper/ad-unit-placement-field.helper';

interface IAdUnitPlacementResult {
  selectedList?: Array<PageAdUnitOption>;
  handleItemRemove: (item: PageAdUnitOption) => void;
}

const AdUnitPlacementResult: React.FC<IAdUnitPlacementResult> = props => {
  const { selectedList = [], handleItemRemove } = props;

  const { adUnitList, placementList } = selectedList.reduce(
    (acc, curr) => {
      if (curr.type === AdItemUnitType.AdSlot) {
        return {
          ...acc,
          adUnitList: acc.adUnitList.concat(curr),
        };
      }
      return {
        ...acc,
        placementList: acc.placementList.concat(curr),
      };
    },
    { adUnitList: [], placementList: [] } as Record<'adUnitList' | 'placementList', Array<PageAdUnitOption>>,
  );

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-medium" color={carterColors['text-600']}>
          Selected Item: {selectedList.length}
        </Typography>
      </div>
      {selectedList.length > 0 ? (
        <div className={styles.body_container}>
          {placementList.length > 0 && (
            <>
              <Typography variant="body-large-semibold">Placement</Typography>
              <div className={styles.list_container}>
                {placementList.map(item => (
                  <div className={styles.list_item}>
                    <Typography trimLength={30}>{item.item.name}</Typography>
                    <Trash2Icon size={20} color={carterColors['red-500']} onClick={() => handleItemRemove(item)} />
                  </div>
                ))}
              </div>
            </>
          )}
          {adUnitList.length > 0 && (
            <>
              <Typography variant="body-large-semibold">Ad Unit</Typography>
              <div className={styles.list_container}>
                {adUnitList.map(item => (
                  <div className={styles.list_item}>
                    <div className={styles.list_name}>
                      <Typography trimLength={30}>
                        {item.item.name}
                      </Typography>
                      <Tooltip
                        title={toTitleCase(item.item.status ? StatusType.Active : StatusType.Inactive)}
                        placement="top"
                      >
                        <div className={styles.activity_dot} data-live={item?.item.status} />
                      </Tooltip>
                    </div>
                    <Trash2Icon size={20} color={carterColors['red-500']} onClick={() => handleItemRemove(item)} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <NoDataPlaceholder
          title="No Selection Yet"
          className={styles.no_data_container}
          description="Select Ad Unit/Placement for this Ad Item through the list on the left"
        />
      )}
    </div>
  );
};

export default AdUnitPlacementResult;
