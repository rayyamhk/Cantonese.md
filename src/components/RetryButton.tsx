import { Button } from '@/components/ui/Button';

export type RetryProps = {
  retry: () => void;
  isRetrying: boolean;
};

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
