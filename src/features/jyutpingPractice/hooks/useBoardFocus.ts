import { useRef, type KeyboardEvent } from 'react';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import type { PracticeFocusTarget } from '@/features/jyutpingPractice/lib/jyutpingGame';

// Where the caret goes in a field it moves to: at the end, coming back to
// it, and at the start, going on to it
type Caret = 'start' | 'end';

const focusField = (field: HTMLInputElement, caret: Caret = 'end') => {
  // The row brings the field to its middle itself
  field.focus({ preventScroll: true });
  const at = caret === 'start' ? 0 : field.value.length;
  field.setSelectionRange(at, at);
};

// Backspace in an empty field, and the arrow keys at a field's ends, go on
// to the field beside it
const stepFromKey = ({
  key,
  currentTarget,
}: KeyboardEvent<HTMLInputElement>) => {
  const { value, selectionStart, selectionEnd } = currentTarget;
  const isAtStart = selectionStart === 0 && selectionEnd === 0;
  const isAtEnd = selectionStart === value.length;
  if (
    (key === 'Backspace' && value === '') ||
    (key === 'ArrowLeft' && isAtStart)
  ) {
    return -1;
  }
  return key === 'ArrowRight' && isAtEnd ? 1 : 0;
};

// Moves the focus where a move says, once the board shows the place. Enter
// submits in a field and presses the button that moves on, so it plays a whole
// round.
export const useBoardFocus = (isFocusedOnStart: boolean) => {
  const fields = useRef<(HTMLInputElement | null)[]>([]);
  const moveOnRef = useRef<HTMLButtonElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);
  const requestFocus = useFocusRequest<PracticeFocusTarget>(
    isFocusedOnStart ? { target: 'field', index: 0 } : null,
    (request) => {
      if (request.target === 'field') {
        const field = fields.current[request.index];
        if (field) {
          focusField(field);
        }
      } else {
        const targets = { moveOn: moveOnRef, restart: restartRef };
        targets[request.target].current?.focus();
      }
    },
  );

  const fieldRef = (index: number) => (field: HTMLInputElement | null) => {
    fields.current[index] = field;
  };

  const moveBetweenFields = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    const step = stepFromKey(event);
    const to = step === 0 ? null : fields.current[index + step];
    if (to) {
      event.preventDefault();
      focusField(to, step < 0 ? 'end' : 'start');
    }
  };

  return {
    fieldRef,
    moveOnRef,
    restartRef,
    requestFocus,
    moveBetweenFields,
  };
};
