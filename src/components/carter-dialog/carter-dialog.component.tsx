import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dialog as CarterDslDialog } from 'carter-dsl';
import type { ButtonProps } from 'carter-dsl';
import { DialogActionsProvider, useDialogActions } from './context/carter-dialog-actions.context';
import type { CarterDialogProps, DialogAction } from './carter-dialog.types';
import styles from './carter-dialog.module.scss';

const ANIMATION_MS = 200;

const getCarterDialogPortalTarget = (): HTMLElement => {
  const openDrawer = document.querySelector<HTMLElement>('[role="dialog"][data-state="open"]');
  return openDrawer ?? document.body;
};

const toButtonProps = (actions: DialogAction[], closeOnAction: boolean, onClose: () => void): ButtonProps[] =>
  actions.map(({ id: _id, testId, onClick, ...rest }) => ({
    ...rest,
    'data-testid': testId,
    onClick: event => {
      event.stopPropagation();
      onClick?.(event);
      if (closeOnAction) {
        onClose();
      }
    },
  }));

const CarterDialogPanel = ({
  title,
  testId,
  description,
  variant,
  width,
  icon,
  showCloseButton = true,
  closeOnAction = true,
  onClose,
  children,
  className,
}: Omit<
  CarterDialogProps,
  'open' | 'actions' | 'blockCloseOnBackdropClick' | 'instanceId' | 'onExited' | 'actionSync'
>) => {
  const { actions } = useDialogActions();
  const buttonActions = useMemo(
    () => toButtonProps(actions, closeOnAction, onClose),
    [actions, closeOnAction, onClose],
  );

  return (
    <CarterDslDialog
      title={title}
      data-testid={testId}
      description={description}
      variant={variant}
      width={width}
      icon={icon}
      showCloseButton={showCloseButton}
      onClose={onClose}
      actions={buttonActions}
      className={className}
    >
      {children}
    </CarterDslDialog>
  );
};

const CarterDialog = ({
  open,
  onClose,
  onExited,
  title,
  testId,
  description,
  variant,
  width,
  icon,
  showCloseButton = true,
  actions = [],
  closeOnAction = true,
  actionSync,
  children,
  hideBody,
  blockCloseOnBackdropClick = false,
  instanceId,
  className,
}: CarterDialogProps) => {
  const shouldHideBody = hideBody ?? (children == null || children === false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const portalTargetRef = useRef<HTMLElement | null>(null);
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;

  const [present, setPresent] = useState(open);
  const [active, setActive] = useState(false);

  if (present && !portalTargetRef.current && typeof document !== 'undefined') {
    portalTargetRef.current = getCarterDialogPortalTarget();
  }
  if (!present) {
    portalTargetRef.current = null;
  }

  useEffect(() => {
    if (open) {
      setPresent(true);
      // Paint closed styles first, then flip to open so the enter transition runs.
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setActive(true));
      });
      return () => cancelAnimationFrame(frame);
    }

    setActive(false);
  }, [open]);

  useEffect(() => {
    if (open || active || !present) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timeout = window.setTimeout(
      () => {
        setPresent(false);
        onExitedRef.current?.();
      },
      prefersReducedMotion ? 0 : ANIMATION_MS,
    );

    return () => clearTimeout(timeout);
  }, [open, active, present]);

  useEffect(() => {
    if (!present) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [present]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!present || !dialog) {
      return;
    }

    // Use show() (non-modal) so z-index participates in normal stacking —
    // showModal() would put this in the top layer above alerts/toasts.
    // Overlay pointer-events + portal keep it interactive over drawer scroll-lock.
    if (!dialog.open) {
      dialog.show();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [present]);

  // Window capture runs before the drawer's document Escape listener, so we can
  // close only this dialog without also dismissing an underlying drawer.
  useEffect(() => {
    if (!present || !active) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [present, active, onClose]);

  const portalTarget = portalTargetRef.current;
  if (!present || !portalTarget) {
    return null;
  }

  const handleBackdropClose = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (blockCloseOnBackdropClick) {
      return;
    }
    window.setTimeout(() => onClose(), 0);
  };

  const handleRequestClose = () => {
    window.setTimeout(() => onClose(), 0);
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      className={[styles.overlay, active ? styles.open : ''].filter(Boolean).join(' ')}
      onCancel={event => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <button type="button" className={styles.backdrop} aria-label="Close dialog" onClick={handleBackdropClose} />
      <div className={styles.content}>
        <DialogActionsProvider key={instanceId} initialActions={actions}>
          {actionSync}
          <div className={shouldHideBody ? styles.hide_body : undefined}>
            <CarterDialogPanel
              title={title}
              testId={testId}
              description={description}
              variant={variant}
              width={width}
              icon={icon}
              showCloseButton={showCloseButton}
              closeOnAction={closeOnAction}
              onClose={handleRequestClose}
              className={className}
            >
              {children}
            </CarterDialogPanel>
          </div>
        </DialogActionsProvider>
      </div>
    </dialog>,
    portalTarget,
  );
};

export default CarterDialog;
