import { useEffect } from 'react';

let openModalCount = 0;
let savedBodyOverflow = '';

/**
 * Shared modal/sheet accessibility hook:
 * - Locks background body scroll (reference-counted for nested dialogs)
 * - Closes on Escape key press
 */
export function useModalEffects(isOpen: boolean, onClose: () => void, allowEscape = true) {
  useEffect(() => {
    if (!isOpen) return;

    if (openModalCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalCount += 1;

    const onKeyDown = (e: KeyboardEvent) => {
      if (allowEscape && e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
    };
  }, [isOpen, onClose, allowEscape]);
}
