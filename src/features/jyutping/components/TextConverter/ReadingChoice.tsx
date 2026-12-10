import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/Popover';
import type { CharacterSegment } from '@/features/jyutping/lib/jyutpingConversion';
import { CharacterRuby } from './CharacterRuby';

type ReadingChoiceProps = {
  segment: CharacterSegment;
  onChoose: (index: number, reading: string) => void;
};

// A character with more than one candidate: underlined, and pressed to choose
// another reading
export const ReadingChoice = ({ segment, onChoose }: ReadingChoiceProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const { index, character, reading, candidates } = segment;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label={`${character}，而家讀 ${reading}，揀其他讀音`}
        className="focus-visible:ring-ring/50 cursor-pointer rounded-md outline-none focus-visible:ring-3"
      >
        <CharacterRuby
          character={character}
          reading={reading}
          characterClassName="decoration-muted-foreground underline decoration-dotted decoration-2 underline-offset-[0.3em]"
        />
      </PopoverTrigger>
      <PopoverContent className="flex flex-col gap-2 py-3">
        <PopoverTitle>「{character}」嘅讀音</PopoverTitle>
        <div className="flex flex-wrap gap-1.5">
          {candidates.map((candidate) => {
            const isCurrent = candidate === reading;
            return (
              <Button
                key={candidate}
                variant={isCurrent ? 'default' : 'outline'}
                size="sm"
                aria-pressed={isCurrent}
                onClick={() => {
                  onChoose(index, candidate);
                  setIsOpen(false);
                }}
              >
                {isCurrent && <IconCheck aria-hidden />}
                {candidate}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
};
