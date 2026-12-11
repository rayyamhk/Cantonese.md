import { useState } from 'react';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

// Copies the Jyutping, and says so for a while
export const CopyButton = ({ text }: { text: string }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleCopy}
      className={cn(
        isCopied &&
          'border-green-600 bg-green-600 text-white hover:bg-green-700 hover:text-white dark:bg-green-600 dark:hover:bg-green-700',
      )}
    >
      {isCopied ? (
        <IconCheck className="animate-in zoom-in spin-in" />
      ) : (
        <IconCopy />
      )}
      {isCopied ? '已複製' : '複製'}
    </Button>
  );
};
