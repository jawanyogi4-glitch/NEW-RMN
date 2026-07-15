/**
 * Helper functions for unified placement form component
 */

export interface HierarchyLevel {
  type: 'channel' | 'campaignObjective' | 'adType' | 'adExchange';
  name: string;
  data: any;
}

export interface ParentContext {
  channelName?: string;
  campaignObjectiveName?: string;
  adTypeName?: string;
  deviceTypeName?: string;
}

/**
 * Type labels mapping for hierarchy types
 */
const HIERARCHY_TYPE_LABELS: Record<HierarchyLevel['type'], string> = {
  channel: 'Channel',
  campaignObjective: 'Campaign Objective',
  adType: 'Ad Type',
  adExchange: 'Ad Exchange',
} as const;

/**
 * Get formatted header text for hierarchy level
 */
export const getHierarchyHeaderText = (hierarchyLevel: HierarchyLevel): string => {
  const label = HIERARCHY_TYPE_LABELS[hierarchyLevel.type];
  return `${label}: ${hierarchyLevel.name}`;
};

/**
 * Title for the miller-column strip (Figma: full-width bar above scrolling columns), e.g. "Channel: Facebook (Meta)".
 */
export const getMillerColumnsSectionTitle = (hierarchy: HierarchyLevel[]): string => {
  const channelLevel = hierarchy.find(level => level.type === 'channel');
  if (channelLevel?.name) {
    return `Channel: ${channelLevel.name}`;
  }
  const first = hierarchy[0];
  return first ? getHierarchyHeaderText(first) : '';
};

/**
 * Build parent context from hierarchy using reduce function
 * More efficient than multiple find() calls
 */
export const buildParentContext = (hierarchy: HierarchyLevel[]): ParentContext => {
  return hierarchy.reduce((context, item) => {
    switch (item.type) {
      case 'channel':
        context.channelName = item.name;
        break;
      case 'campaignObjective':
        context.campaignObjectiveName = item.name;
        break;
      case 'adType':
        context.adTypeName = item.name;
        break;
    }

    if (item.data?.deviceTypeName) {
      context.deviceTypeName = item.data.deviceTypeName;
    }
    return context;
  }, {} as ParentContext);
};

/**
 * Check if hierarchy level should be expanded/collapsed
 */
export const shouldExpandHierarchyLevel = (
  currentHierarchy: HierarchyLevel[],
  targetLevel: HierarchyLevel,
  index: number,
): boolean => {
  const existingLevel = currentHierarchy[index];

  if (targetLevel.type === 'adExchange') {
    return (
      existingLevel?.type === 'adExchange' &&
      existingLevel?.data?.parentPlacement?.placementId === targetLevel.data?.parentPlacement?.placementId
    );
  }

  return existingLevel?.name === targetLevel.name && existingLevel?.type === targetLevel.type;
};

/**
 * Update hierarchy by expanding or collapsing at specific index
 */
export const updateHierarchy = (
  currentHierarchy: HierarchyLevel[],
  level: HierarchyLevel,
  index: number,
): HierarchyLevel[] => {
  if (shouldExpandHierarchyLevel(currentHierarchy, level, index)) {
    // Collapse: remove items from index onwards
    return currentHierarchy.slice(0, index);
  } else {
    // Expand: replace items from index with new level
    return currentHierarchy.slice(0, index).concat(level);
  }
};

/**
 * Check if container needs horizontal scrolling
 */
export const shouldScrollContainer = (container: HTMLElement | null): boolean => {
  if (!container) return false;
  return container.scrollWidth > container.clientWidth;
};

/**
 * Scroll container to the right edge smoothly
 */
export const scrollContainerToRight = (container: HTMLElement | null): void => {
  if (!container || !shouldScrollContainer(container)) return;

  container.scrollTo({
    left: container.scrollWidth,
    behavior: 'smooth',
  });
};
