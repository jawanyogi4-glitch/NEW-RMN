import { TransformedVersionGroupsType } from './media-plan-types';

export const getVersionEdgeByMediaPlanId = (
  versionGroups: TransformedVersionGroupsType[],
  selectedId: string | string[] | undefined,
  position: 'first' | 'last' = 'last',
) => {
  const group = versionGroups.find(g => g.versions?.some(v => v?.mediaPlan?.id === selectedId));

  if (!group?.versions?.length) return null;

  return position === 'first' ? group.versions[0] : group.versions[group.versions.length - 1];
};

// show msg for each dsp lowest allowed budget
export const getMinimumBudgetMessage = (segments: Array<{ label: string; floorBudgetCents?: number }>): string => {
  const defaultMin = 20;
  const specialFloors: string[] = [];

  segments.forEach(s => {
    const floor = s.floorBudgetCents ? s.floorBudgetCents / 100 : defaultMin;
    if (floor !== defaultMin) {
      specialFloors.push(`$${floor} minimum for ${s.label}`);
    }
  });

  if (specialFloors.length === 0) {
    return `Each DSP in an ad item requires a minimum budget of $${defaultMin}.`;
  }

  return `Each DSP in an ad item requires a minimum budget of $${defaultMin}, with ${specialFloors.join(' and ')}.`;
};
