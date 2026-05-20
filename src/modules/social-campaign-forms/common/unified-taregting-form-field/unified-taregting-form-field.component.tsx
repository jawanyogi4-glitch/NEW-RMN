import { PropsWithChildren, useEffect, useRef, useState } from 'react';
import { Button, ButtonGroup, carterColors, Typography } from 'shyftlabs-dsl';
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, PlusIcon } from '@/lib/icons';
import styles from './unified-targeting-form-field.module.scss';

type THeader = {
  icon?: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  type?: 'warning' | 'success' | 'info' | 'danger';
};

type TButtonGroupOption = {
  title: string;
  icon?: React.ReactNode;
  disabled?: boolean;
};

interface IUnifiedTargetingFormField {
  header: THeader;
  noPadding?: boolean;
  actionable?: boolean;
  actionTitle?: string;
  isTargetingAdded?: boolean;
  autoUpdateToggle?: boolean;
  toolTipData?: string;
  allowCollapse?: boolean;
  defaultOpen?: boolean;
  onRemoveTargeting?: () => void;
  handleAutoUpdateToggle?: () => void;
  errorMessage?: string;
  topRounded?: boolean;
  bottomRounded?: boolean;
  buttonGroupOptions?: TButtonGroupOption[];
  activeOption?: string;
  onOptionChange?: (optionTitle: string) => void;
  showFullHeight?: boolean;
}

const UnifiedTargetingFormField: React.FC<PropsWithChildren<IUnifiedTargetingFormField>> = props => {
  const {
    actionable = true,
    noPadding = false,
    header,
    defaultOpen = false,
    isTargetingAdded,
    children,
    onRemoveTargeting,
    allowCollapse = true,
    errorMessage,
    topRounded = false,
    bottomRounded = false,
    buttonGroupOptions,
    activeOption,
    onOptionChange,
    showFullHeight = false,
  } = props;
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultOpen || !!isTargetingAdded);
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
    <div
      className={styles.container}
      data-top-rounded={topRounded}
      data-bottom-rounded={bottomRounded}
      data-error={!!errorMessage}
    >
      <div className={styles.header_container}>
        <div className={styles.header_info}>
          {header.icon && (
            <div data-type={header.type} className={styles.icon}>
              {header.icon}
            </div>
          )}
          <div className={styles.title_container}>
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              {header.title}
            </Typography>
            <Typography variant="body-regular" color={carterColors['text-600']}>
              {header.subtitle}
            </Typography>
          </div>
        </div>
        {actionable && (
          <div className={styles.header_right_wrap}>
            {(isTargetingAdded || isExpanded) && allowCollapse && (
              <Button
                data-expanded={isExpanded}
                iconPosition="left"
                variant="tertiary"
                size="small"
                icon={isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
                onClick={handleExpansionChange}
              />
            )}
            {!(!isTargetingAdded && isExpanded) && (
              <Button
                size="small"
                iconPosition="left"
                onClick={handleTargetingChange}
                disabled={!isTargetingAdded && isExpanded}
                variant={!isTargetingAdded ? 'tertiary' : 'danger'}
                icon={!isTargetingAdded ? <PlusIcon /> : <CloseIcon className={styles.close_icon} />}
              />
            )}
          </div>
        )}
        {buttonGroupOptions && buttonGroupOptions.length > 0 && (
          <div className={styles.button_group_container}>
            <ButtonGroup
              initialActive={activeOption}
              buttons={buttonGroupOptions.map(option => ({
                label: option.title,
                size: 'small',
                icon: option.icon,
                iconPosition: 'left',
                disabled: option.disabled,
                onClick: () => !option.disabled && onOptionChange?.(option.title),
              }))}
            />
          </div>
        )}
      </div>
      <div
        ref={contentRef}
        className={styles.body_container}
        data-no-padding={noPadding}
        data-expanded={isExpanded}
        style={showFullHeight ? undefined : { maxHeight }}
      >
        {children}
      </div>
    </div>
  );
};

export default UnifiedTargetingFormField;
