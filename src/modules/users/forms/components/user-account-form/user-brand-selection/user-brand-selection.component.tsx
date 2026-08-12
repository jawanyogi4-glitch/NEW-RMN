import { useRouter } from 'next/router';
import { useFormikContext } from 'formik';
import { Button, carterColors, Typography } from 'carter-dsl';
import { PlusIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { getTouchedFieldError } from '@/common/form-helper';
import { UserFormInput } from '../../../helper/user-form.helper';
import BrandSelectionPanel from './brand-selection-panel/brand-selection-panel.component';
import SelectedBrandPanel from './seletced-brand-panel/selected-brand-panel.component';
import styles from './user-brand-selection.module.scss';

interface IUserBrandSelection {
  disabled?: boolean;
  testId?: string;
  disableParentAdvertiserSelection?: boolean;
  canAddNewBrand?: boolean;
}

const UserBrandSelection: React.FC<IUserBrandSelection> = props => {
  const router = useRouter();
  const {
    disabled = false,
    testId = 'user-brand-selection',
    disableParentAdvertiserSelection = false,
    canAddNewBrand = false,
  } = props;
  const { errors, touched } = useFormikContext<UserFormInput>();
  const brandsError = getTouchedFieldError(touched, errors, 'selectedBrands');

  return (
    <div className={styles.container} data-testid={testId}>
      <div className={styles.header_container}>
        <Typography variant="body-strong" color={carterColors['text-secondary']}>
          Select Brand *
        </Typography>
        {canAddNewBrand && (
          <Button
            variant="secondary"
            size="small"
            startIcon={<PlusIcon />}
            data-testid="add-new-advertiser"
            onClick={() => router.push(ROUTES.ADVERTISERS.ADD_ADVERTISER)}
          >
            Add New
          </Button>
        )}
      </div>

      <div className={styles.body_container}>
        {!disabled && (
          <div className={styles.selection_panel}>
            <BrandSelectionPanel
              disabled={disabled}
              disableParentAdvertiserSelection={disableParentAdvertiserSelection}
              testId={`${testId}-panel`}
            />
          </div>
        )}
        <div className={styles.selected_panel}>
          <SelectedBrandPanel
            disabled={disabled}
            disableParentAdvertiserSelection={disableParentAdvertiserSelection}
            testId={`${testId}-selected`}
          />
        </div>
      </div>

      {brandsError && (
        <Typography variant="label-small" color={carterColors['red-500']} data-testid={`${testId}-error`}>
          {brandsError}
        </Typography>
      )}
    </div>
  );
};

export default UserBrandSelection;
