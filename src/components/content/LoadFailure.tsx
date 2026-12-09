import { Button } from '@/components/ui/Button';
import { LoadError } from './LoadError';

type RetryProps = {
  retry: () => void;
  isRetrying: boolean;
};

// What shows in place of entries that fail to load: the list's page, or a
// game's board
export const LoadFailure = (props: RetryProps) => (
  <>
    <LoadError />
    <RetryButton {...props} />
  </>
);

// Tries to load the entries again. It keeps the focus while it tries, so that
// the reader is not lost, but cannot be pressed again until it is done.
export const RetryButton = ({ retry, isRetrying }: RetryProps) => (
  <Button
    variant="outline"
    onClick={retry}
    disabled={isRetrying}
    focusableWhenDisabled
  >
    再試
  </Button>
);
