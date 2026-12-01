import { useState } from 'react';
import { IconArrowRight, IconRefresh } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Link } from '@/components/ui/Link';
import { Section } from '@/components/Section';
import { useFetchEntrySummaries } from '@/hooks/useQuery';
import { addresses } from '@/lib/addresses';
import { sampleSuggestions } from '@/lib/entrySelection';
import type { EntrySummary } from '@/configurations/types';
import { type ContentType } from '@/configurations/registry';
import { renderers } from '@/configurations/renderers';
import { CardGrid } from './CardGrid';
import { LoadError } from './LoadError';

type SuggestionsProps<T extends ContentType> = {
  contentType: T;
  initialEntries: EntrySummary<T>[];
  currentFileName?: string;
};

// Next.js keeps the state of a page when moving from one entry to another.
// The key discards it, so that each entry starts with its own suggestions.
export const Suggestions = <T extends ContentType>(
  props: SuggestionsProps<T>,
) => <SuggestionsSection key={props.currentFileName} {...props} />;

const SuggestionsSection = <T extends ContentType>({
  contentType,
  initialEntries,
  currentFileName,
}: SuggestionsProps<T>) => {
  const [entries, setEntries] = useState(initialEntries);
  const fetchEntrySummaries = useFetchEntrySummaries(contentType);
  const {
    mutate: shuffle,
    isPending,
    isError,
  } = useMutation({
    mutationFn: fetchEntrySummaries,
    networkMode: 'always', // Fail when offline instead of waiting for the network
    onSuccess: (summaries) =>
      setEntries(sampleSuggestions(summaries, currentFileName)),
  });

  const renderer = renderers[contentType];
  const shuffleButtonProps = {
    variant: 'outline',
    onClick: () => shuffle(),
    disabled: isPending,
    focusableWhenDisabled: true,
  } as const;

  return (
    <Section
      title={renderer.renderSuggestionsTitle()}
      subtitle={renderer.renderSuggestionsSubtitle()}
      actionButton={
        <>
          <Button {...shuffleButtonProps} className="hidden md:inline-flex">
            <IconRefresh />
            換一批
          </Button>
          <Button
            {...shuffleButtonProps}
            size="icon"
            aria-label="換一批"
            className="md:hidden"
          >
            <IconRefresh />
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-8">
        <CardGrid
          contentType={contentType}
          entries={entries}
          isBusy={isPending}
        />
        {isError && <LoadError />}
        <Button
          variant="link"
          render={<Link href={addresses.list(contentType).path} />}
          nativeButton={false}
        >
          睇多啲
          <IconArrowRight />
        </Button>
      </div>
    </Section>
  );
};
