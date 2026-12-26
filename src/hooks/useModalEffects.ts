import { useEffect, useRef } from 'react';

interface ModalEntry {
  id: symbol;
  getAllowEscape: () => boolean;
  onClose: () => void;
}

const modalStack: ModalEntry[] = [];
let savedBodyOverflow = '';
let globalKeyListenerAttached = false;

/**
 * Attempts to close only the top-most open modal on Escape or Android Back.
 * Returns `true` if a modal was open (consuming the event even when non-dismissible).
 */
export function tryCloseTopModal(): boolean {
  const top = modalStack[modalStack.length - 1];
  if (!top) return false;
  if (top.getAllowEscape()) {
    top.onClose();
  }
  return true;
}

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && modalStack.length > 0) {
    e.preventDefault();
    e.stopImmediatePropagation();
    tryCloseTopModal();
  }
}

function ensureKeyListener() {
  if (globalKeyListenerAttached || typeof window === 'undefined') return;
  globalKeyListenerAttached = true;
  window.addEventListener('keydown', handleGlobalKeyDown);
}

/**
 * Shared LIFO modal/sheet accessibility hook:
 * - Locks background body scroll while any modal is open
 * - Closes only the top-most modal on Escape (no double-dismiss on stacked dialogs)
 * - Integrates cleanly with App.tsx Android hardware Back via `tryCloseTopModal()`
 * - Stores `onClose` in a ref so 1s timer ticks never churn listeners or body styles
 */
export function useModalEffects(isOpen: boolean, onClose: () => void, allowEscape = true) {
  const onCloseRef = useRef(onClose);
  const allowRef = useRef(allowEscape);
  onCloseRef.current = onClose;
  allowRef.current = allowEscape;

  useEffect(() => {
    if (!isOpen) return;
    ensureKeyListener();

    if (modalStack.length === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }

    const entry: ModalEntry = {
      id: Symbol('modal'),
      getAllowEscape: () => allowRef.current,
      onClose: () => onCloseRef.current(),
    };
    modalStack.push(entry);

    return () => {
      const idx = modalStack.findIndex((m) => m.id === entry.id);
      if (idx !== -1) modalStack.splice(idx, 1);
      if (modalStack.length === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
    };
  }, [isOpen]);
}
