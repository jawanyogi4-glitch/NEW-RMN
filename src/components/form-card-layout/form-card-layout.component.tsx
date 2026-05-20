import { PropsWithChildren, useEffect, useRef, useState } from 'react';
import { Button } from 'shyftlabs-dsl';
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, PlusIcon } from '@/lib/icons';
import FormHeaderSnippet, {
  IFormHeaderSnippet,
} from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import styles from './form-card-layout.module.scss';

/** Pass `collapseProps` to enable accordion-style expand/collapse on the card body. */
export interface IFormCardLayoutCollapseProps {
  /** Initial expanded state when uncontrolled. Ignored when `expanded` is set. */
  defaultExpanded?: boolean;
  /** Controlled expanded state. Pair with `onExpandedChange` to toggle from the parent. */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** When false, the chevron toggle is hidden. Default true. */
  allowChevron?: boolean;
  /** When true, shows Plus / Close like unified targeting (with chevron rules below). */
  showAddRemoveActions?: boolean;
  /** True when the section has values — shows Close; chevron only collapses, Close runs `onDismiss`. */
  isActive?: boolean;
  /** Close only: parent clears data / state (same as `onRemoveTargeting` on unified targeting). Chevron handles collapse. */
  onDismiss?: () => void;
}

interface IFormCardLayout {
  headerProps?: IFormHeaderSnippet;
  collapseProps?: IFormCardLayoutCollapseProps;
}

const FormCardLayout: React.FC<PropsWithChildren<IFormCardLayout>> = props => {
  const { headerProps: userHeaderProps = { title: '' }, collapseProps, children } = props;

  const collapsible = collapseProps !== undefined;
  const defaultExpanded = collapseProps?.defaultExpanded ?? true;
  const expandedProp = collapseProps?.expanded;
  const onExpandedChange = collapseProps?.onExpandedChange;
  const allowChevron = collapseProps?.allowChevron ?? true;
  const showAddRemoveActions = collapseProps?.showAddRemoveActions ?? false;
  const isActive = collapseProps?.isActive ?? false;
  const onDismiss = collapseProps?.onDismiss;

  const isControlled = expandedProp !== undefined;
  const [internalExpanded, setInternalExpanded] = useState(
    () => defaultExpanded || !!(collapseProps?.showAddRemoveActions && collapseProps?.isActive),
  );
  const isExpanded = isControlled ? expandedProp : internalExpanded;

  const [maxHeight, setMaxHeight] = useState<string>('0px');
  const contentRef = useRef<HTMLDivElement | null>(null);

  const setExpanded = (next: boolean) => {
    if (!isControlled) {
      setInternalExpanded(next);
    }
    onExpandedChange?.(next);
  };

  const handleChevronToggle = () => setExpanded(!isExpanded);

  const handleAddOrRemove = () => {
    if (isActive) {
      onDismiss?.();
      return;
    }
    setExpanded(true);
  };

  const prevIsActiveRef = useRef<boolean | undefined>(undefined);

  useEffect(() => {
    if (!collapsible || !showAddRemoveActions) {
      prevIsActiveRef.current = isActive;
      return;
    }

    const prevActive = prevIsActiveRef.current;
    prevIsActiveRef.current = isActive;

    if (!isActive) {
      return;
    }

    const becameActive = prevActive === undefined || prevActive === false;
    if (!becameActive) {
      return;
    }

    if (isControlled) {
      if (expandedProp === false) {
        onExpandedChange?.(true);
      }
      return;
    }

    setInternalExpanded(prevExpanded => prevExpanded || true);
  }, [isActive, collapsible, showAddRemoveActions, isControlled, expandedProp, onExpandedChange]);

  useEffect(() => {
    if (!collapsible || !contentRef.current) {
      return;
    }
    if (isExpanded) {
      const scrollHeight = contentRef.current.scrollHeight;
      setMaxHeight(`${scrollHeight + 48}px`);
    } else {
      setMaxHeight('0px');
    }
  }, [collapsible, isExpanded, children]);

  const showChevron = allowChevron && (!showAddRemoveActions || isActive || isExpanded);
  const showPlusOrClose = showAddRemoveActions && (isActive || !isExpanded);

  const collapseControls = collapsible ? (
    <>
      {showChevron && (
        <Button
          data-expanded={isExpanded}
          iconPosition="left"
          variant="tertiary"
          size="small"
          icon={isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
          onClick={handleChevronToggle}
          aria-expanded={isExpanded}
        />
      )}
      {showPlusOrClose && (
        <Button
          size="small"
          iconPosition="left"
          onClick={handleAddOrRemove}
          disabled={isExpanded && isActive === false}
          variant={isActive ? 'danger' : 'tertiary'}
          className={styles.add_remove_button}
          data-active={isActive}
          icon={isActive ? <CloseIcon /> : <PlusIcon />}
        />
      )}
    </>
  ) : null;

  const mergedHeaderProps: IFormHeaderSnippet = {
    ...userHeaderProps,
    ActionComponent: collapsible ? (
      <div className={styles.header_actions}>
        {userHeaderProps.ActionComponent}
        {collapseControls}
      </div>
    ) : (
      userHeaderProps.ActionComponent
    ),
  };

  return (
    <div className={styles.container}>
      <FormHeaderSnippet {...mergedHeaderProps} />
      {collapsible ? (
        <div ref={contentRef} className={styles.body} data-expanded={isExpanded} style={{ maxHeight }}>
          {children}
        </div>
      ) : (
        children
      )}
    </div>
  );
};

export default FormCardLayout;
