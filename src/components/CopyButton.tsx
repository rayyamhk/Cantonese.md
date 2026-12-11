import {
  useEffect,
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
};

const COPIED_FOR = 2000; // Milliseconds

// Copies the text, then says 已複製 for a while instead of its label
export const CopyButton = ({
  text,
  icon,
  children,
  className,
  ...props
}: CopyButtonProps) => {
  // When it last copied, so that each press says so for the whole time
  const [copiedAt, setCopiedAt] = useState<number>();

  useEffect(() => {
    if (copiedAt === undefined) return;
    const timeout = setTimeout(() => setCopiedAt(undefined), COPIED_FOR);
    return () => clearTimeout(timeout);
  }, [copiedAt]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAt(Date.now());
    } catch {
      // Such as when the browser refuses access: the label stays as it is
    }
  };

  const isCopied = copiedAt !== undefined;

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
      <span role="status" className="sr-only">
        {isCopied ? '已複製' : ''}
      </span>
    </>
  );
};
