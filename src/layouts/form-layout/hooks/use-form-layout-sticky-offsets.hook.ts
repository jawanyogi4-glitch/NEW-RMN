import { RefObject, useLayoutEffect, useRef, useState } from 'react';

const PANEL_STACK_GAP_PX = 24;

type UseFormLayoutStickyOffsetsOptions = {
  estimatesVisible: boolean;
};

type UseFormLayoutStickyOffsetsResult = {
  headerRef: RefObject<HTMLDivElement>;
  estimatesPanelRef: RefObject<HTMLDivElement>;
  estimatesStickyTop: number;
  progressStickyTop: number;
};

export function useFormLayoutStickyOffsets(
  options: UseFormLayoutStickyOffsetsOptions,
): UseFormLayoutStickyOffsetsResult {
  const { estimatesVisible } = options;
  const headerRef = useRef<HTMLDivElement>(null);
  const estimatesPanelRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [estimatesHeight, setEstimatesHeight] = useState(0);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) {
      return;
    }
    const measure = () => {
      setHeaderHeight(Math.round(el.getBoundingClientRect().height));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!estimatesVisible) {
      setEstimatesHeight(0);
      return;
    }
    const el = estimatesPanelRef.current;
    if (!el) {
      return;
    }
    const measure = () => {
      setEstimatesHeight(Math.round(el.getBoundingClientRect().height));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [estimatesVisible]);

  const estimatesStickyTop = headerHeight + PANEL_STACK_GAP_PX;
  const progressStickyTop = estimatesVisible
    ? headerHeight + 2 * PANEL_STACK_GAP_PX + estimatesHeight
    : headerHeight + PANEL_STACK_GAP_PX;

  return {
    headerRef,
    estimatesPanelRef,
    estimatesStickyTop,
    progressStickyTop,
  };
}
