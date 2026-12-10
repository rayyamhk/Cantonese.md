import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/Input';

type SyllableFieldProps = {
  character: string;
  isInvalid: boolean;
} & ComponentProps<typeof Input>;

// Where the reader types the syllable of the character above it, named after
// that character. It leaves the spelling alone.
export const SyllableField = ({
  character,
  isInvalid,
  ...props
}: SyllableFieldProps) => (
  <Input
    aria-label={`「${character}」嘅粵拼`}
    aria-invalid={isInvalid || undefined}
    autoComplete="off"
    autoCorrect="off"
    autoCapitalize="off"
    spellCheck={false}
    // 16px, or a phone zooms in on it
    className="h-8 w-17 rounded-lg px-0 text-center text-base font-normal tracking-tight md:text-base"
    {...props}
  />
);
