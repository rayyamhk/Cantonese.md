import { type ComponentProps, useRef } from 'react';
import { Input } from '@/components/ui/Input';
import { characterPrompt } from '@/features/jyutpingLadder/lib/ladderMessages';
import { cn } from '@/lib/utils';

// Where the reader types the character of the next step. Most type it with an
// input method, where Enter picks a candidate, so Enter adds the step only once
// nothing is being composed.
export const CharacterField = ({
  className,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: ComponentProps<typeof Input>) => {
  const isComposing = useRef(false);

  return (
    <Input
      aria-label="下一步嘅字"
      placeholder={characterPrompt}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      // 16px, or a phone zooms in on it
      className={cn('h-10 text-center text-base md:text-base', className)}
      onCompositionStart={(event) => {
        isComposing.current = true;
        onCompositionStart?.(event);
      }}
      onCompositionEnd={(event) => {
        isComposing.current = false;
        onCompositionEnd?.(event);
      }}
      onKeyDown={(event) => {
        // Safari ends composing before the Enter that picks a candidate, and
        // marks that Enter with key code 229 instead
        const isPickingCandidate =
          isComposing.current ||
          event.nativeEvent.isComposing ||
          event.keyCode === 229;
        if (event.key === 'Enter' && isPickingCandidate) {
          event.preventDefault();
          return;
        }
        onKeyDown?.(event);
      }}
      {...props}
    />
  );
};
