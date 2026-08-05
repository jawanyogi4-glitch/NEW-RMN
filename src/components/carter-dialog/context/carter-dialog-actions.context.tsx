import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { DialogAction } from '../carter-dialog.types';

export type DialogActionsContextValue = {
  actions: DialogAction[];
  setActions: (actions: DialogAction[]) => void;
  updateAction: (id: string, patch: Partial<DialogAction>) => void;
  removeAction: (id: string) => void;
};

const DialogActionsContext = createContext<DialogActionsContextValue | null>(null);

type DialogActionsProviderProps = {
  initialActions?: DialogAction[];
  children: React.ReactNode;
};

export const DialogActionsProvider = ({ initialActions = [], children }: DialogActionsProviderProps) => {
  const [actions, setActionsState] = useState<DialogAction[]>(initialActions);

  const setActions = useCallback((next: DialogAction[]) => {
    setActionsState(next);
  }, []);

  const updateAction = useCallback((id: string, patch: Partial<DialogAction>) => {
    setActionsState(prev => prev.map(action => (action.id === id ? { ...action, ...patch } : action)));
  }, []);

  const removeAction = useCallback((id: string) => {
    setActionsState(prev => prev.filter(action => action.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      actions,
      setActions,
      updateAction,
      removeAction,
    }),
    [actions, setActions, updateAction, removeAction],
  );

  return <DialogActionsContext.Provider value={value}>{children}</DialogActionsContext.Provider>;
};

export const useDialogActions = (): DialogActionsContextValue => {
  const ctx = useContext(DialogActionsContext);
  if (!ctx) {
    throw new Error('useDialogActions must be used within a Carter dialog Content tree');
  }
  return ctx;
};
