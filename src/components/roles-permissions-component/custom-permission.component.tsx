import { CarterSelect } from 'shyftlabs-dsl';
import type { CustomPermission as CustomPermissionProps } from '@/types/users';
import styles from './permissions.module.scss';

const CustomPermission: React.FC<CustomPermissionProps> = ({
  options,
  onPermissionSelect,
  selectedPermission,
  permissionKey,
  disabled,
}) => {
  return (
    <div className={styles.customPermission}>
      {disabled ? (
        <>{selectedPermission}</>
      ) : (
        <CarterSelect
          options={options.map(item => {
            return {
              label: item,
              value: item,
            };
          })}
          disabled={disabled}
          placeholder=""
          readOnly={true}
          value={selectedPermission || options[0]}
          id="timeZoneName"
          width="100%"
          onChange={({ target: { value } }) => {
            onPermissionSelect(value, permissionKey);
          }}
        />
      )}
    </div>
  );
};

export default CustomPermission;
