import { type RefObject, useEffect, useEffectEvent } from 'react';
import type { JyutdleAction } from '@/features/jyutdle/lib/jyutdlePlay';

type JyutdleKeyPressesOptions = {
  boardRef: RefObject<HTMLElement | null>; // Takes the focus as the reader types
  isOver: boolean;
  hasRoom: boolean; // Whether the draft can take another character
  act: (action: JyutdleAction) => void;
};

const isInteractiveTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    Boolean(target.closest('[role="dialog"]'))
  );
};

const isActivatableTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(
    target.closest(
      'a[href], button, [role="button"], [role="link"], [role="combobox"], [role="menuitem"]',
    ),
  );

const NON_CHARACTER_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'Escape',
  'Tab',
]);

const isImeKey = (event: KeyboardEvent) =>
  event.key === 'Process' ||
  (event.isComposing && !NON_CHARACTER_KEYS.has(event.key));

// Turns what the reader types, wherever on the page, into Jyutdle's actions,
// and leaves alone the keys meant for something else
export const useJyutdleKeyPresses = ({
  boardRef,
  isOver,
  hasRoom,
  act,
}: JyutdleKeyPressesOptions) => {
  // So that the next Enter submits, rather than pressing what had the focus
  const focusBoard = () => {
    if (document.activeElement !== boardRef.current) {
      boardRef.current?.focus();
    }
  };

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      isOver ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      isInteractiveTarget(event.target)
    ) {
      return;
    }

    if (isImeKey(event)) {
      event.preventDefault();
      focusBoard();
      act({ type: 'ime' });
      return;
    }

    if (event.key === 'Enter') {
      if (isActivatableTarget(event.target)) {
        return;
      }
      event.preventDefault();
      if (event.repeat) {
        return;
      }
      act({ type: 'submit' });
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      focusBoard();
      act({ type: 'backspace' });
    } else if (/^[a-zA-Z0-9]$/.test(event.key)) {
      event.preventDefault();
      focusBoard();
      act({ type: 'key', key: event.key.toLowerCase() });
    } else if (event.key.length === 1 && event.key !== ' ') {
      if (hasRoom) {
        event.preventDefault();
        focusBoard();
        act({ type: 'key', key: event.key });
      }
    }
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      handleKeyDown(event);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
};
