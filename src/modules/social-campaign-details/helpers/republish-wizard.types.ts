import { UnifiedAdItemMappingInput } from 'types';

export type RepublishStep = 'idle' | 'confirm' | 'entitySelect' | 'pendingChanges' | 'creating';

export type RepublishWizardState = {
  step: RepublishStep;
  pendingChangeIds: string[];
  unifiedAdItemList: UnifiedAdItemMappingInput[];
};

export const INITIAL_REPUBLISH_STATE: RepublishWizardState = {
  step: 'idle',
  pendingChangeIds: [],
  unifiedAdItemList: [],
};
