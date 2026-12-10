import { useState } from 'react';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

// The Jyutping alone, to copy into a message or a document
export const PlainLine = ({ line }: { line: string }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(line);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="bg-muted/50 flex items-start gap-3 rounded-2xl p-4">
      <p className="flex-1 font-mono text-sm leading-relaxed break-words whitespace-pre-wrap md:text-base">
        {line}
      </p>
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
    </div>
  );
};
