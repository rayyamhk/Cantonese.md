import { useEffect, useEffectEvent, useState } from 'react';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import {
  getKeyboardStatuses,
  type JyutdleDictionary,
  type JyutdleState,
} from '@/features/jyutping/lib/jyutdle';
import {
  getDigraphPositions,
  getLivePreview,
} from '@/features/jyutping/lib/jyutdleCues';
import {
  getJyutdleStarter,
  type JyutdleAction,
  type JyutdleFocusTarget,
  playJyutdle,
  startJyutdlePlay,
} from '@/features/jyutping/lib/jyutdlePlay';

type JyutdlePlayOptions = {
  initialState: JyutdleState;
  dictionary: JyutdleDictionary;
  isFocused: boolean; // Whether the board takes focus as it opens
  isAssistOn?: boolean;
  onFocus: (target: JyutdleFocusTarget) => void;
  onStateChange: (state: JyutdleState) => void;
  onAnnounce: (message: string) => void;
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

// One day of Jyutdle as the reader plays it: turns key presses into moves,
// and does what each move says (announce, save and move focus).
export const useJyutdlePlay = ({
  initialState,
  dictionary,
  isFocused,
  isAssistOn = false,
  onFocus,
  onStateChange,
  onAnnounce,
}: JyutdlePlayOptions) => {
  const [play, setPlay] = useState(() => startJyutdlePlay(initialState));
  const wasOver = initialState.status !== 'playing';
  const requestFocus = useFocusRequest<JyutdleFocusTarget>(
    isFocused ? (wasOver ? 'end' : 'board') : null,
    onFocus,
  );

  const { state, draft, message, shakeCount } = play;
  const targetLength = state.target.syllable.length;
  const letterSlots = targetLength - 1;
  const isOver = state.status !== 'playing';

  const act = (action: JyutdleAction) => {
    const move = playJyutdle(play, action, dictionary);
    setPlay(move.play);
    if (move.save) {
      onStateChange(move.play.state);
    }
    if (move.announcement !== undefined) {
      onAnnounce(move.announcement);
    }
    if (move.focus) {
      requestFocus(move.focus);
    }
  };

  const pressKey = (key: string) => act({ type: 'key', key });
  const pressPiece = (piece: string) => act({ type: 'piece', piece });
  const backspace = (count = 1) => act({ type: 'backspace', count });
  const submit = () => act({ type: 'submit', assisted: isAssistOn });
  const fillStarter = () => act({ type: 'starter' });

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
      onFocus('board');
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
      submit();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      onFocus('board');
      backspace();
    } else if (/^[a-zA-Z0-9]$/.test(event.key)) {
      event.preventDefault();
      onFocus('board');
      pressKey(event.key.toLowerCase());
    } else if (event.key.length === 1 && event.key !== ' ') {
      if (draft.length < targetLength) {
        event.preventDefault();
        onFocus('board');
        pressKey(event.key);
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

  return {
    state,
    wasOver,
    isOver,
    draft,
    message,
    shakeCount,
    targetLength,
    letterSlots,
    keyboardStatuses: getKeyboardStatuses(state.guesses),
    preview: isOver
      ? ({ stage: 'none' } as const)
      : getLivePreview(draft, targetLength, dictionary),
    activeDigraphs: getDigraphPositions(draft.slice(0, letterSlots)),
    starter: getJyutdleStarter(play, dictionary),
    pressKey,
    pressPiece,
    backspace,
    submit,
    fillStarter,
  };
};
