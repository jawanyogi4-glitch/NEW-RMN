import { useState, useCallback, useEffect, useRef } from 'react';
import { CHAT_AGENT_DRAWER_WIDTH_STORAGE_KEY } from '@/common/constants';

const MIN_WIDTH_PERCENT = 25;
const MAX_WIDTH_PERCENT = 60;
const DEFAULT_WIDTH_PERCENT = 25;
const STEP_PERCENT = 1;

interface UseDrawerResizeReturn {
  drawerWidth: number;
  isResizing: boolean;
  handlePointerDown: (e: React.PointerEvent) => void;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  resizeOverlayStyle: React.CSSProperties;
}

const getStoredWidth = (): number => {
  if (globalThis.window === undefined) return DEFAULT_WIDTH_PERCENT;

  const stored = localStorage.getItem(CHAT_AGENT_DRAWER_WIDTH_STORAGE_KEY);
  if (!stored) return DEFAULT_WIDTH_PERCENT;

  const parsed = Number.parseFloat(stored);
  return !Number.isNaN(parsed) && parsed >= MIN_WIDTH_PERCENT && parsed <= MAX_WIDTH_PERCENT
    ? parsed
    : DEFAULT_WIDTH_PERCENT;
};

const saveWidth = (width: number): void => {
  if (globalThis.window !== undefined) {
    localStorage.setItem(CHAT_AGENT_DRAWER_WIDTH_STORAGE_KEY, width.toString());
  }
};

const calculateNewWidth = (startX: number, currentX: number, startWidth: number): number => {
  const deltaX = startX - currentX;
  const viewportWidth = globalThis.window.innerWidth;
  const deltaPercent = (deltaX / viewportWidth) * 100;
  const newWidthPercent = startWidth + deltaPercent;

  return Math.min(Math.max(newWidthPercent, MIN_WIDTH_PERCENT), MAX_WIDTH_PERCENT);
};

export const useDrawerResize = (): UseDrawerResizeReturn => {
  const [drawerWidth, setDrawerWidth] = useState<number>(getStoredWidth);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const resizeDataRef = useRef({ startX: 0, startWidth: DEFAULT_WIDTH_PERCENT });

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();

      setIsResizing(true);
      resizeDataRef.current = {
        startX: e.clientX,
        startWidth: drawerWidth,
      };
    },
    [drawerWidth],
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isResizing) return;

      const { startX, startWidth } = resizeDataRef.current;
      const newWidth = calculateNewWidth(startX, e.clientX, startWidth);
      setDrawerWidth(newWidth);
    },
    [isResizing],
  );

  const handlePointerUp = useCallback(() => {
    if (!isResizing) return;

    setIsResizing(false);
    saveWidth(drawerWidth);
  }, [isResizing, drawerWidth]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setDrawerWidth(prev => {
        const newWidth = Math.min(prev + STEP_PERCENT, MAX_WIDTH_PERCENT);
        saveWidth(newWidth);
        return newWidth;
      });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setDrawerWidth(prev => {
        const newWidth = Math.max(prev - STEP_PERCENT, MIN_WIDTH_PERCENT);
        saveWidth(newWidth);
        return newWidth;
      });
    }
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    globalThis.window.addEventListener('pointermove', handlePointerMove);
    globalThis.window.addEventListener('pointerup', handlePointerUp);

    return () => {
      globalThis.window.removeEventListener('pointermove', handlePointerMove);
      globalThis.window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isResizing, handlePointerMove, handlePointerUp]);

  const resizeOverlayStyle: React.CSSProperties = isResizing
    ? {
        position: 'fixed',
        inset: 0,
        cursor: 'ew-resize',
        userSelect: 'none',
        zIndex: 9999,
      }
    : {};

  return {
    drawerWidth,
    isResizing,
    handlePointerDown,
    handleKeyDown,
    resizeOverlayStyle,
  };
};
