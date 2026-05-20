import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from '../../../styles/sections/common/form-header-snippet.module.scss';

export interface IFormHeaderSnippet {
  iconVariant?: 'info' | 'warning' | 'danger' | 'success' | 'purple';
  icon?: React.ReactNode;
  title: string;
  subTitle?: React.ReactNode;
  borderBottom?: boolean;
  noPadding?: boolean;
  ActionComponent?: React.ReactNode;
}

const FormHeaderSnippet: React.FC<IFormHeaderSnippet> = props => {
  const {
    icon,
    iconVariant = 'info',
    title,
    subTitle,
    borderBottom = true,
    noPadding = false,
    ActionComponent,
  } = props;
  return (
    <div className={styles.container} data-no-padding={noPadding} data-border-bottom={borderBottom}>
      <div className={styles.info_container}>
        <div className={styles.icon_wrapper} data-variant={iconVariant}>
          {icon}
        </div>
        <div>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {title}
          </Typography>
          <Typography variant="body-regular" color={carterColors['text-600']}>
            {subTitle}
          </Typography>
        </div>
      </div>
      {ActionComponent}
    </div>
  );
};

export default FormHeaderSnippet;
