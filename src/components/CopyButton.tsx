import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { IconCheck } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

type CopyButtonProps = Omit<ComponentProps<typeof Button>, 'onClick'> & {
  text: string; // What it copies
  icon: ReactNode; // Before the label, until it has copied
  // Says it on a status line the page has, in place of one of its own
  onAnnounce?: (announcement: string) => void;
};

const COPIED_FOR = 2000; // Milliseconds

// Copies the text, then says 已複製 for a while instead of its label
export const CopyButton = ({
  text,
  icon,
  onAnnounce,
  children,
  className,
  ...props
}: CopyButtonProps) => {
  const [isCopied, setIsCopied] = useState(false);
  // Started at the press itself, not once React has drawn it, so that each
  // press says so for the whole time
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timeout.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Such as when the browser refuses access: the label stays as it is
      return;
    }
    clearTimeout(timeout.current);
    setIsCopied(true);
    onAnnounce?.('已複製');
    timeout.current = setTimeout(() => setIsCopied(false), COPIED_FOR);
  };

  return (
    <>
      <Button
        {...props}
        onClick={copy}
        className={cn(
          isCopied &&
            'border-green-600 bg-green-600 text-white hover:bg-green-700 hover:text-white dark:bg-green-600 dark:text-white dark:hover:bg-green-700',
          className,
        )}
      >
        {isCopied ? <IconCheck className="animate-in zoom-in spin-in" /> : icon}
        {isCopied ? '已複製' : children}
      </Button>
      {/* A button that changes its own name is not read out. Out of the
          layout, so it adds no gap in a row of buttons. */}
      {!onAnnounce && (
        <span role="status" className="sr-only">
          {isCopied ? '已複製' : ''}
        </span>
      )}
    </>
  );
};
