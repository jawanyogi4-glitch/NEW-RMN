import { Badge, carterColors, Tooltip } from 'shyftlabs-dsl';
import { Typography } from 'carter-dsl';
import styles from './topbar-button.module.scss';

interface TopBarButtonProps {
  icon: React.ReactNode;
  label?: string;
  onClick?: () => void;
  interactive?: boolean;
  tooltip?: string;
  testId?: string;
  badgeCount?: number;
}

const getBadgeCount = (count: number): string => {
  if (count > 99) return '99+';
  return String(count).padStart(2, '0');
};

const TopBarButton: React.FC<TopBarButtonProps> = ({
  icon,
  label,
  onClick,
  interactive,
  tooltip,
  testId,
  badgeCount = 0,
}) => {
  const isInteractive = interactive ?? Boolean(onClick);
  const className = [
    styles.container,
    label ? styles.with_label : styles.icon_only,
    isInteractive ? styles.interactive : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className={styles.icon}>{icon}</span>
      {label && <Typography variant="label-default">{label}</Typography>}
      {badgeCount > 0 && (
        <span className={styles.badge}>
          <Badge
            variant="secondary"
            label={getBadgeCount(badgeCount)}
            backgroundColor={carterColors['red-500']}
            color={carterColors['grey-100']}
          />
        </span>
      )}
    </>
  );

  const element = isInteractive ? (
    <button type="button" className={className} onClick={onClick} data-testid={testId}>
      {content}
    </button>
  ) : (
    <div className={className} data-testid={testId}>
      {content}
    </div>
  );

  if (tooltip) {
    return <Tooltip title={tooltip}>{element}</Tooltip>;
  }

  return element;
};

export default TopBarButton;
