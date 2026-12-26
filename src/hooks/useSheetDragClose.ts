import { useRef, useState } from 'react';
import type { TouchEvent as ReactTouchEvent, CSSProperties } from 'react';

interface UseSheetDragCloseOptions {
  onClose: () => void;
  thresholdPx?: number;
}

/**
 * Silky swipe-down-to-close gesture hook for mobile bottom sheets.
 * Uses a synchronous ref (`dragYRef`) so fast downward flicks never read stale state.
 */
export function useSheetDragClose({
  onClose,
  thresholdPx = 92,
}: UseSheetDragCloseOptions) {
  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const dragYRef = useRef<number>(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const updateDragY = (val: number) => {
    dragYRef.current = val;
    setDragY(val);
  };

  const onTouchStart = (e: ReactTouchEvent) => {
    if (e.touches.length !== 1) return;
    startYRef.current = e.touches[0].clientY;
    startTimeRef.current = Date.now();
    dragYRef.current = 0;
    setIsDragging(true);
  };

  const onTouchMove = (e: ReactTouchEvent) => {
    if (startYRef.current === null) return;
    const dy = e.touches[0].clientY - startYRef.current;
    if (dy > 0) {
      updateDragY(dy);
    } else {
      updateDragY(dy * 0.12);
    }
  };

  const onTouchEnd = () => {
    if (startYRef.current === null) return;
    const currentY = dragYRef.current;
    const elapsed = Math.max(1, Date.now() - startTimeRef.current);
    const velocity = currentY / elapsed; // px/ms
    const shouldClose = currentY > thresholdPx || (currentY > 48 && velocity > 0.55);

    startYRef.current = null;
    setIsDragging(false);
    updateDragY(0);

    if (shouldClose) {
      onClose();
    }
  };

  const onTouchCancel = () => {
    startYRef.current = null;
    setIsDragging(false);
    updateDragY(0);
  };

  const sheetStyle: CSSProperties = {
    transform: dragY !== 0 ? `translateY(${dragY}px)` : undefined,
    transition: isDragging
      ? 'none'
      : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const backdropStyle: CSSProperties = {
    opacity: dragY > 0 ? Math.max(0.2, 1 - dragY / 360) : 1,
    transition: isDragging ? 'none' : 'opacity 0.25s ease',
  };

  const bodyScrollTouchHandlers = {
    onTouchStart: (e: ReactTouchEvent<HTMLDivElement>) => {
      if (e.currentTarget.scrollTop <= 0 && e.touches.length === 1) {
        startYRef.current = e.touches[0].clientY;
        startTimeRef.current = Date.now();
        dragYRef.current = 0;
        setIsDragging(false);
      } else {
        startYRef.current = null;
      }
    },
    onTouchMove: (e: ReactTouchEvent<HTMLDivElement>) => {
      if (startYRef.current === null) return;
      if (e.currentTarget.scrollTop > 0) {
        startYRef.current = null;
        setIsDragging(false);
        updateDragY(0);
        return;
      }
      const dy = e.touches[0].clientY - startYRef.current;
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
    sheetStyle,
    backdropStyle,
    handleTouchProps: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel,
    },
    bodyScrollTouchHandlers,
  };
}
