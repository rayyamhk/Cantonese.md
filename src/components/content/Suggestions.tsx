import { useState } from 'react';
import { IconArrowRight, IconRefresh } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import type { EntrySummary } from '@/features/entries/types';
import { useLoadEntrySummaries } from '@/hooks/useEntrySummaries';
import type { Address } from '@/lib/addresses';
import { sampleSuggestions } from '@/lib/entrySelection';
import { CardGrid, type Cards } from './CardGrid';
import { LoadError } from './LoadError';

type SuggestionsProps<S extends EntrySummary> = {
  summariesAddress: string; // From `dataAddresses`
  listAddress: Address; // Where 睇多啲 leads
  title: string;
  subtitle: string;
  cards: Cards<S>;
  initialEntries: S[];
  currentFileName?: string;
};

// Next.js keeps the state of a page when moving from one entry to another.
// The key discards it, so that each entry starts with its own suggestions.
export const Suggestions = <S extends EntrySummary>(
  props: SuggestionsProps<S>,
) => <SuggestionsSection key={props.currentFileName} {...props} />;

const SuggestionsSection = <S extends EntrySummary>({
  summariesAddress,
  listAddress,
  title,
  subtitle,
  cards,
  initialEntries,
  currentFileName,
}: SuggestionsProps<S>) => {
  const [entries, setEntries] = useState(initialEntries);
  const loadEntrySummaries = useLoadEntrySummaries<S>(summariesAddress);
  const {
    mutate: shuffle,
    isPending,
    isError,
  } = useMutation({
    mutationFn: loadEntrySummaries,
    networkMode: 'always', // Fail when offline instead of waiting for the network
    onSuccess: (summaries) =>
      setEntries(sampleSuggestions(summaries, currentFileName)),
  });

  const shuffleButtonProps = {
    variant: 'outline',
    onClick: () => shuffle(),
    disabled: isPending,
    focusableWhenDisabled: true,
  } as const;

  return (
    <Section
      title={title}
      subtitle={subtitle}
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
        <CardGrid cards={cards} entries={entries} isBusy={isPending} />
        {isError && <LoadError />}
        <ButtonLink href={listAddress.path} variant="link">
          睇多啲
          <IconArrowRight />
        </ButtonLink>
      </div>
    </Section>
  );
};
