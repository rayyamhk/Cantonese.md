import { Button } from '@/components/ui/Button';
import { LoadError } from '@/components/content/LoadError';

type LoadFailureProps = {
  retry: () => void;
  isRetrying: boolean;
};

// What a game shows in place of its board when its entries fail to load. The
// button keeps the focus while it tries again, so that the reader is not lost.
export const LoadFailure = ({ retry, isRetrying }: LoadFailureProps) => (
  <>
    <LoadError />
    <Button
      variant="outline"
      onClick={retry}
      disabled={isRetrying}
      focusableWhenDisabled
    >
      再試
    </Button>
  </>
);
