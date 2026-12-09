import { Button } from '@/components/ui/Button';
import { LoadError } from './LoadError';

type LoadFailureProps = {
  retry: () => void;
  isRetrying: boolean;
};

// What shows in place of entries that fail to load: the list's page, or a
// game's board. The button keeps the focus while it tries again, so that the
// reader is not lost.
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
