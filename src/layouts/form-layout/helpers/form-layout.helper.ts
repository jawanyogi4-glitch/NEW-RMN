type TStickyTopPositionForFormLayout = {
  positionFor: 'summary' | 'estimates';
  hasEstimates?: boolean;
  hasMultiSteps?: boolean;
};

export const getStickyTopPositionForFormLayout = (options: TStickyTopPositionForFormLayout) => {
  const { positionFor, hasEstimates, hasMultiSteps } = options;
  const HEADER_HEIGHT_WITH_GAP = 80;
  const HEADER_HEIGHT_WITH_STEPS = 135;
  const ESTIMATES_PANEL_HEIGHT = 220;
  if (positionFor === 'estimates') {
    return hasMultiSteps ? HEADER_HEIGHT_WITH_STEPS : HEADER_HEIGHT_WITH_GAP;
  }
  if (positionFor === 'summary') {
    if (hasEstimates) {
      return hasMultiSteps
        ? HEADER_HEIGHT_WITH_STEPS + ESTIMATES_PANEL_HEIGHT + 24
        : HEADER_HEIGHT_WITH_GAP + ESTIMATES_PANEL_HEIGHT + 24;
    }
    return hasMultiSteps ? HEADER_HEIGHT_WITH_STEPS : HEADER_HEIGHT_WITH_GAP;
  }
};

export const AD_ITEM_ESTIMATE_PANEL_TOOLTIP =
  'Estimated results are calculated using ad type, duration, budget, goals, bid type, pacing weight, and keywords';
