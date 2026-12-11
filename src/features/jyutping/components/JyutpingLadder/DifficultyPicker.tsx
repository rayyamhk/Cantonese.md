import { Toggle } from '@/components/ui/Toggle';
import {
  type Difficulty,
  DIFFICULTIES,
} from '@/features/jyutping/lib/jyutpingLadder';

type DifficultyPickerProps = {
  difficulty: Difficulty;
  onChange: (difficulty: Difficulty) => void;
};

// How many steps a ladder takes at fewest: 3, 4 or 5
export const DifficultyPicker = ({
  difficulty,
  onChange,
}: DifficultyPickerProps) => (
  <div role="group" aria-label="難度" className="flex justify-center gap-2">
    {DIFFICULTIES.map((option) => (
      <Toggle
        key={option}
        variant="outline"
        pressed={option === difficulty}
        // Pressing the chosen one again keeps it
        onPressedChange={() => onChange(option)}
      >
        {option} 步
      </Toggle>
    ))}
  </div>
);
