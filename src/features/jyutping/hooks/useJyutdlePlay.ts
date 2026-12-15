import { useEffect, useEffectEvent, useState } from 'react';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import {
  appendKey,
  appendPiece,
  getKeyboardStatuses,
  type JyutdleDictionary,
  type JyutdleState,
  submitGuess,
} from '@/features/jyutping/lib/jyutdle';
import {
  describeGuessAnnouncement,
  getDigraphPositions,
  getLivePreview,
} from '@/features/jyutping/lib/jyutdleCues';
import {
  explainJyutdleInputRejection,
  explainJyutdleSubmitRejection,
  JYUTDLE_IME_NUDGE,
} from '@/features/jyutping/lib/jyutdleNudges';
import { pickStarterWord } from '@/features/jyutping/lib/jyutdleStarter';

// Where focus moves when a day starts from 展開新一日 or when a game ends
export type JyutdleFocusTarget = 'board' | 'end';

type PlayState = {
  state: JyutdleState;
  draft: string;
  message: string;
  shakeCount: number;
};

// What a move changes. The game state and draft stay as they are unless given,
// while any previous refusal message clears unless the move sets a new one.
type Move = {
  state?: JyutdleState;
  draft?: string;
  message?: string;
  shake?: boolean;
  announcement: string; // For a screen reader to say
  focus?: JyutdleFocusTarget; // Stays where it is if omitted
};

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

// One day of Jyutdle as the reader plays it: guesses, draft, refusals,
// announcements, physical keyboard input, and focus targets.
export const useJyutdlePlay = ({
  initialState,
  dictionary,
  isFocused,
  isAssistOn = false,
  onFocus,
  onStateChange,
  onAnnounce,
}: JyutdlePlayOptions) => {
  const [play, setPlay] = useState<PlayState>({
    state: initialState,
    draft: '',
    message: '',
    shakeCount: 0,
  });
  const wasOver = initialState.status !== 'playing';
  const requestFocus = useFocusRequest<JyutdleFocusTarget>(
    isFocused ? (wasOver ? 'end' : 'board') : null,
    onFocus,
  );

  const { state, draft, message, shakeCount } = play;
  const targetLength = state.target.syllable.length;
  const letterSlots = targetLength - 1;
  const isOver = state.status !== 'playing';
  const starter =
    !isOver && state.guesses.length === 0
      ? pickStarterWord(state.target.syllable, dictionary.shownCharacters)
      : undefined;

  // Every move goes through here so none forgets to clear a previous message,
  // persist an accepted guess, announce itself, or move focus.
  const applyMove = ({
    announcement,
    focus,
    shake = false,
    ...changes
  }: Move) => {
    setPlay((current) => ({
      state: changes.state ?? current.state,
      draft: changes.draft ?? current.draft,
      message: changes.message ?? '',
      shakeCount: shake ? current.shakeCount + 1 : current.shakeCount,
    }));
    if (changes.state) {
      onStateChange(changes.state);
    }
    onAnnounce(announcement);
    if (focus) {
      requestFocus(focus);
    }
  };

  const refuse = (text: string) => {
    if (!text) {
      return;
    }
    applyMove({ message: text, shake: true, announcement: text });
  };

  const pressKey = (key: string) => {
    if (isOver) {
      return;
    }
    const result = appendKey(draft, key, targetLength);
    if (result.ok) {
      // Clear announcement so the same refusal twice is heard twice
      applyMove({ draft: result.draft, announcement: '' });
    } else {
      refuse(
        explainJyutdleInputRejection(result.reason, key, draft, letterSlots),
      );
    }
  };

  const pressPiece = (piece: string) => {
    if (isOver) {
      return;
    }
    const result = appendPiece(draft, piece, targetLength);
    if (result.ok) {
      applyMove({ draft: result.draft, announcement: '' });
    } else {
      refuse(
        explainJyutdleInputRejection(
          result.reason,
          result.key,
          draft,
          letterSlots,
        ),
      );
    }
  };

  const backspace = (count = 1) => {
    if (isOver || draft.length === 0 || count <= 0) {
      return;
    }
    applyMove({
      draft: draft.slice(0, Math.max(0, draft.length - count)),
      announcement: '',
    });
  };

  const submit = () => {
    if (isOver) {
      return;
    }
    const result = submitGuess(state, draft, dictionary, {
      assisted: isAssistOn,
    });
    if (!result.accepted) {
      refuse(
        explainJyutdleSubmitRejection(
          result.reason,
          draft,
          targetLength,
          dictionary,
        ),
      );
      return;
    }

    if (result.state.status === 'won') {
      applyMove({
        state: result.state,
        draft: '',
        announcement: `估中咗！答案係${state.target.character} ${state.target.syllable}，用咗 ${result.state.guesses.length} 次。`,
        focus: 'end',
      });
    } else if (result.state.status === 'lost') {
      applyMove({
        state: result.state,
        draft: '',
        announcement: `今次估唔中。答案係${state.target.character} ${state.target.syllable}。`,
        focus: 'end',
      });
    } else {
      applyMove({
        state: result.state,
        draft: '',
        announcement: describeGuessAnnouncement(result.guess),
      });
    }
  };

  const fillStarter = () => {
    if (!starter || isOver) {
      return;
    }
    applyMove({
      draft: starter.syllable,
      announcement: `已填入起手字：${starter.character} ${starter.syllable}，按提交就可以試估。`,
    });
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
      onFocus('board');
      refuse(JYUTDLE_IME_NUDGE);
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
    starter,
    pressKey,
    pressPiece,
    backspace,
    submit,
    fillStarter,
  };
};
