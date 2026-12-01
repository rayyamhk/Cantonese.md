import { useRef, type ComponentProps } from 'react';
import { useRouter } from 'next/router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/Command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Separator } from '@/components/ui/Separator';
import { Typography } from '@/components/ui/Typography';
import {
  useSearch,
  type SearchScope,
  type SearchState,
} from '@/hooks/useSearch';
import { addresses } from '@/lib/addresses';
import { contentRegistry, type ContentType } from '@/configurations/registry';
import { renderers } from '@/configurations/renderers';
import type { EntrySummary } from '@/configurations/types';
import { cn } from '@/lib/utils';

type SearchModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const scopeOptions: { label: string; value: SearchScope }[] = [
  { label: '全部', value: 'all' },
  ...Object.values(contentRegistry).map((config) => ({
    label: config.label,
    value: config.contentType,
  })),
];

export const SearchModal = ({ open, onOpenChange }: SearchModalProps) => {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const { query, setQuery, scope, setScope, state, retry, reset } = useSearch({
    enabled: open,
  });

  const hasMatches = state.status === 'ready' && state.total > 0;

  const closeModal = () => {
    reset();
    onOpenChange(false);
  };

  const handleRetry = async () => {
    const isLoaded = await retry();

    // The button that had the focus is gone
    if (isLoaded) {
      inputRef.current?.focus();
    }
  };

  const handleSelect = async (summary: EntrySummary) => {
    closeModal();
    await router.push(addresses.entry(summary).path);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          reset();
        }

        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-w-2xl overflow-hidden shadow-[0_30px_120px_rgba(0,0,0,0.18)]"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>搜尋 Cantonese.md</DialogTitle>
          <DialogDescription>
            你可以用中文或者粵拼嚟搜尋。用上下箭咀揀結果，撳 Enter
            去到嗰個頁面，或者撳 Esc 閂返搜尋。
          </DialogDescription>
        </DialogHeader>
        <Command loop shouldFilter={false} label="搜尋 Cantonese.md">
          <div className="p-4">
            <CommandInput
              ref={inputRef}
              autoFocus
              placeholder="搜尋文字或粵拼..."
              value={query}
              onValueChange={setQuery}
            />

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div onKeyDown={keepKeyFromCommand}>
                <Select
                  items={scopeOptions}
                  value={scope}
                  onValueChange={(value) => setScope(value ?? 'all')}
                >
                  <SelectTrigger aria-label="搜尋範圍" className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {scopeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <Typography variant="muted" className="hidden sm:block">
                撳上下箭咀揀，撳 Enter 去睇，撳 Esc 閂返
              </Typography>
            </div>
          </div>

          <Separator />

          <div role="status">
            <SearchStatus state={state} />
          </div>

          {state.status === 'failed' && (
            <div
              onKeyDown={keepKeyFromCommand}
              className="flex justify-center pb-10"
            >
              <Button
                variant="outline"
                onClick={handleRetry}
                disabled={state.isRetrying}
                focusableWhenDisabled
              >
                再試
              </Button>
            </div>
          )}

          <CommandList
            aria-busy={state.status === 'loading'}
            className={cn('max-h-[26rem]', hasMatches && 'p-2')}
          >
            {hasMatches && (
              <CommandGroup
                heading={
                  state.matches.length < state.total
                    ? `搜尋結果（${state.total}，顯示首 ${state.matches.length} 個）`
                    : `搜尋結果（${state.total}）`
                }
              >
                {state.matches.map((summary) => (
                  <CommandItem
                    key={summary.id}
                    value={summary.id}
                    onSelect={() => {
                      handleSelect(summary);
                    }}
                  >
                    {renderSearchResult(summary)}
                    <Badge variant="secondary">
                      {contentRegistry[summary.contentType].label}
                    </Badge>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
};

// Rendered in a status element, so that screen readers announce it
const SearchStatus = ({ state }: { state: SearchState }) => {
  switch (state.status) {
    case 'idle':
      return <Message>輸入文字或者粵拼開始搜尋</Message>;

    case 'loading':
      return <Message>搜尋中...</Message>;

    case 'failed':
      return state.isRetrying ? (
        <>
          <span className="sr-only">搜尋中...</span>
          <FailureMessage key="retrying" aria-hidden />
        </>
      ) : (
        // A separate element from the one above, so that each failure is announced
        <FailureMessage key="failed" />
      );

    case 'ready': {
      const { matches, total } = state;
      if (total === 0) return <Message>揾唔到任何嘢</Message>;

      return (
        <span className="sr-only">
          {matches.length < total
            ? `揾到 ${total} 個結果，顯示首 ${matches.length} 個`
            : `揾到 ${total} 個結果`}
        </span>
      );
    }
  }
};

const Message = ({ className, ...props }: ComponentProps<'p'>) => (
  <p
    className={cn(
      'text-muted-foreground px-2 py-12 text-center text-sm',
      className,
    )}
    {...props}
  />
);

const FailureMessage = (props: ComponentProps<'p'>) => (
  <Message className="text-destructive pb-4" {...props}>
    搜尋失敗，遲啲再試下。
  </Message>
);

// Command acts on every key pressed inside it: Enter opens a result and the arrows
// move through them. Its other controls need these keys themselves.
const keepKeyFromCommand = (event: React.KeyboardEvent) => {
  // Escape still has to close the modal
  if (event.key !== 'Escape') {
    event.stopPropagation();
  }
};

/* 
  Introduce a type-safe dispatch helper to render search results based on their content type,
  to avoid 'Correlated Union' problem: TypeScript 
  cannot guarantee that the renderer for a specific contentType matches 
  the union member of the current summary during iteration.
*/
const renderSearchResult = <T extends ContentType>(summary: EntrySummary<T>) =>
  renderers[summary.contentType].renderSearchCard(summary);
