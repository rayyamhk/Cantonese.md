import { Typography } from '@/components/ui/Typography';
import { RetryButton, type RetryProps } from './RetryButton';

type LoadFailureProps = {
  retry?: RetryProps['retry']; // Without it, there is nothing to press
  isRetrying?: boolean;
};

// What shows in place of entries that fail to load: the list's page, a game's
// board, or the suggestions
export const LoadFailure = ({
  retry,
  isRetrying = false,
}: LoadFailureProps) => (
  <>
    <Typography role="alert" className="text-destructive">
      載入失敗，遲啲再試下。
    </Typography>
    {retry && <RetryButton retry={retry} isRetrying={isRetrying} />}
  </>
);
