import { PropsWithChildren, useEffect, useRef, useState } from 'react';
import { Button, carterColors, CarterSwitch, Tooltip, Typography } from 'shyftlabs-dsl';
import { ChevronDownIcon, CloseIcon, InfoIcon, PlusIcon } from '@/lib/icons';
import styles from '../styles/targeting-form-field.module.scss';

type THeader = {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
};

interface ITargetingFormField {
  header: THeader;
  noPadding?: boolean;
  actionable?: boolean;
  actionTitle?: string;
  isTargetingAdded?: boolean;
  autoUpdateToggle?: boolean;
  toolTipData?: string;
  onRemoveTargeting?: () => void;
  handleAutoUpdateToggle?: () => void;
}

const TargetingFormField: React.FC<PropsWithChildren<ITargetingFormField>> = props => {
  const {
    actionable = true,
    noPadding = false,
    header,
    isTargetingAdded,
    children,
    onRemoveTargeting,
    autoUpdateToggle,
    toolTipData,
    handleAutoUpdateToggle,
  } = props;
  const [isExpanded, setIsExpanded] = useState<boolean>(!!isTargetingAdded);
  const [maxHeight, setMaxHeight] = useState<string>('0px');
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isTargetingAdded && !isExpanded) {
      setIsExpanded(isTargetingAdded);
    }
  }, [isTargetingAdded]);

  const handleExpansionChange = () => setIsExpanded(prev => !prev);

  const handleTargetingChange = () => {
    if (isTargetingAdded) {
      if (onRemoveTargeting) {
        onRemoveTargeting();
      }
    } else {
      setIsExpanded(true);
    }
  };

  useEffect(() => {
    if (contentRef.current) {
      if (isExpanded) {
        const scrollHeight = contentRef.current.scrollHeight;
        setMaxHeight(`${scrollHeight + 48}px`);
      } else {
        setMaxHeight('0px');
      }
    }
  }, [isExpanded, children]);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.header_info} data-center={!header.subtitle}>
          {header.icon && <div className={styles.icon}>{header.icon}</div>}
          <div className={styles.title_container}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              {header.title}
            </Typography>
            {header.subtitle && (
              <Typography variant="body-regular" color={carterColors['text-600']}>
                {header.subtitle}
              </Typography>
            )}
          </div>
        </div>
        {actionable && (
          <div className={styles.header_right_wrap}>
            {typeof autoUpdateToggle === 'boolean' && (
              <div className={styles.toggle_wrap}>
                <CarterSwitch
                  checked={autoUpdateToggle}
                  onChange={handleAutoUpdateToggle}
                  label="Auto-Update"
                  id={''}
                />
                <Tooltip
                  title={
                    <div>
                      <Typography color={carterColors['brand-600']}>{toolTipData}</Typography>
                    </div>
                  }
                >
                  <InfoIcon size={16} />
                </Tooltip>
              </div>
            )}
            <Button
              size="small"
              iconPosition="left"
              onClick={handleTargetingChange}
              disabled={!isTargetingAdded && isExpanded}
              variant={!isTargetingAdded ? 'tertiary' : 'danger'}
              icon={!isTargetingAdded ? <PlusIcon /> : <CloseIcon className={styles.close_icon} />}
              data-testid={!isTargetingAdded ? 'aditem-category-plus-button' : 'aditem-category-toggle'}
            />
          </div>
        )}
      </div>
      <div
        ref={contentRef}
        className={styles.body_container}
        data-no-padding={noPadding}
        data-expanded={isExpanded}
        style={{ maxHeight }}
      >
        {children}
      </div>
      {(isTargetingAdded || isExpanded) && (
        <div className={styles.toggle_container}>
          <Button
            className={styles.toggle_btn}
            data-expanded={isExpanded}
            variant="text-only"
            iconPosition="left"
            icon={<ChevronDownIcon />}
            onClick={handleExpansionChange}
            label={isExpanded ? 'Collapse' : 'Expand'}
          />
        </div>
      )}
    </div>
  );
};

export default TargetingFormField;
