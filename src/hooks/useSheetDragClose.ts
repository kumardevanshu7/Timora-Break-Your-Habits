import { useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  TouchEvent as ReactTouchEvent,
  TransitionEvent as ReactTransitionEvent,
} from 'react';

interface UseSheetDragCloseOptions {
  onClose: () => void;
  thresholdPx?: number;
}

/**
 * Silky swipe-down-to-close gesture hook for mobile bottom sheets.
 * Uses instantaneous touchmove velocity, animates fully offscreen before closing,
 * and fades only the backdrop alpha so child sheet content stays crisp.
 */
export function useSheetDragClose({
  onClose,
  thresholdPx = 92,
}: UseSheetDragCloseOptions) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const startYRef = useRef<number | null>(null);
  const lastYRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const lastVelocityRef = useRef<number>(0);
  const dragYRef = useRef<number>(0);
  const isClosingRef = useRef<boolean>(false);
  const closedRef = useRef<boolean>(false);
  const closeTimerRef = useRef<number | null>(null);

  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const updateDragY = (val: number) => {
    dragYRef.current = val;
    setDragY(val);
  };

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const finishClose = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    clearCloseTimer();
    isClosingRef.current = false;
    setIsClosing(false);
    setIsDragging(false);
    updateDragY(0);
    onCloseRef.current();
  };

  useEffect(() => {
    return () => {
      clearCloseTimer();
    };
  }, []);

  const recordMoveSample = (clientY: number) => {
    const now = Date.now();
    const dt = now - lastTimeRef.current;
    if (dt > 0) {
      lastVelocityRef.current = (clientY - lastYRef.current) / dt; // px/ms
      lastYRef.current = clientY;
      lastTimeRef.current = now;
    }
  };

  const beginGesture = (clientY: number, draggingNow: boolean) => {
    const now = Date.now();
    startYRef.current = clientY;
    lastYRef.current = clientY;
    lastTimeRef.current = now;
    lastVelocityRef.current = 0;
    dragYRef.current = 0;
    setIsDragging(draggingNow);
  };

  const onTouchStart = (e: ReactTouchEvent) => {
    if (isClosingRef.current || e.touches.length !== 1) return;
    beginGesture(e.touches[0].clientY, true);
  };

  const onTouchMove = (e: ReactTouchEvent) => {
    if (isClosingRef.current || startYRef.current === null) return;
    const clientY = e.touches[0].clientY;
    recordMoveSample(clientY);
    const dy = clientY - startYRef.current;
    if (dy > 0) {
      updateDragY(dy);
    } else {
      updateDragY(dy * 0.12);
    }
  };

  const onTouchEnd = () => {
    if (isClosingRef.current || startYRef.current === null) return;
    const currentY = dragYRef.current;
    const msSinceLastMove = Date.now() - lastTimeRef.current;
    const velocity = msSinceLastMove > 100 ? 0 : lastVelocityRef.current;
    const shouldClose = currentY > thresholdPx || (currentY > 48 && velocity > 0.55);

    startYRef.current = null;
    setIsDragging(false);

    if (shouldClose) {
      isClosingRef.current = true;
      closedRef.current = false;
      setIsClosing(true);
      clearCloseTimer();
      closeTimerRef.current = window.setTimeout(finishClose, 300);
    } else {
      updateDragY(0);
    }
  };

  const onTouchCancel = () => {
    if (isClosingRef.current) return;
    startYRef.current = null;
    setIsDragging(false);
    updateDragY(0);
  };

  const onSheetTransitionEnd = (e: ReactTransitionEvent<HTMLElement>) => {
    if (isClosingRef.current && e.target === e.currentTarget && e.propertyName === 'transform') {
      finishClose();
    }
  };

  const sheetStyle: CSSProperties = {
    transform: isClosing
      ? 'translateY(100%)'
      : dragY !== 0
        ? `translateY(${dragY}px)`
        : undefined,
    transition: isDragging
      ? 'none'
      : isClosing
        ? 'transform 0.24s cubic-bezier(0.32, 0.72, 0, 1)'
        : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const fade = isClosing ? 0 : dragY > 0 ? Math.max(0.2, 1 - dragY / 360) : 1;
  const backdropStyle: CSSProperties = {
    backgroundColor: `rgba(0, 0, 0, ${0.45 * fade})`,
    transition: isDragging ? 'none' : 'background-color 0.25s ease',
  };

  const bodyScrollTouchHandlers = {
    onTouchStart: (e: ReactTouchEvent<HTMLDivElement>) => {
      if (isClosingRef.current) return;
      if (e.currentTarget.scrollTop <= 0 && e.touches.length === 1) {
        beginGesture(e.touches[0].clientY, false);
      } else {
        startYRef.current = null;
      }
    },
    onTouchMove: (e: ReactTouchEvent<HTMLDivElement>) => {
      if (isClosingRef.current || startYRef.current === null) return;
      if (e.currentTarget.scrollTop > 0) {
        startYRef.current = null;
        setIsDragging(false);
        updateDragY(0);
        return;
      }
      const clientY = e.touches[0].clientY;
      recordMoveSample(clientY);
      const dy = clientY - startYRef.current;
      if (dy > 6) {
        setIsDragging(true);
        updateDragY(dy);
      } else {
        setIsDragging(false);
        updateDragY(0);
      }
    },
    onTouchEnd,
    onTouchCancel,
  };

  return {
    dragY,
    isDragging,
    isClosing,
    sheetStyle,
    backdropStyle,
    onSheetTransitionEnd,
    handleTouchProps: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel,
    },
    bodyScrollTouchHandlers,
  };
}
