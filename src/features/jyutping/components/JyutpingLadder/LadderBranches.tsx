import { IconGitBranch } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import {
  getBranches,
  type Ladder,
  type Step,
} from '@/features/jyutping/lib/jyutpingLadder';

type LadderBranchesProps = {
  ladder: Ladder;
  length: number; // The rung's place: the steps above it, 0 for the start
  onFollow: (path: Step[]) => void;
};

// Under a rung, the paths tried that leave the ladder there, each by its next
// step and how far it went. At the last rung they are the ways already gone
// on (行過); above it, other ways (另一條).
export const LadderBranches = ({
  ladder,
  length,
  onFollow,
}: LadderBranchesProps) => {
  const branches = getBranches(ladder, length);
  if (branches.length === 0) {
    return null;
  }
  const label = length === ladder.steps.length ? '行過' : '另一條';
  return (
    <div className="flex flex-wrap gap-1.5 ps-17 pe-4 pb-2.5">
      {branches.map((path) => {
        const { character, syllable } = path[length]!;
        const count = path.length - length;
        return (
          <Button
            key={`${character}:${syllable}`}
            variant="outline"
            size="xs"
            onClick={() => onFollow(path)}
          >
            <IconGitBranch data-icon="inline-start" aria-hidden />
            {label}：{character} {syllable}
            {count > 1 && `・${count} 步`}
          </Button>
        );
      })}
    </div>
  );
};
