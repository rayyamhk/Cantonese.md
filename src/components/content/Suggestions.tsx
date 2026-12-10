import { useState } from 'react';
import { IconArrowRight, IconRefresh } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { CardGrid, type Cards } from '@/features/entries/CardGrid';
import { sampleSuggestions } from '@/features/entries/entrySelection';
import { LoadError } from '@/features/entries/LoadError';
import type { Idiom } from '@/features/idioms/idiomSchema';
import { useLoadIdiomSummaries } from '@/hooks/useIdiomSummaries';
import { Section } from '@/shared/layout/Section';
import { addresses } from '@/shared/lib/addresses';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';

type SuggestionsProps = {
  title: string;
  subtitle: string;
  cards: Cards<Idiom>;
  initialEntries: Idiom[];
  currentFileName?: string;
};

// Next.js keeps the state of a page when moving from one entry to another.
// The key discards it, so that each entry starts with its own suggestions.
export const Suggestions = (props: SuggestionsProps) => (
  <SuggestionsSection key={props.currentFileName} {...props} />
);

const SuggestionsSection = ({
  title,
  subtitle,
  cards,
  initialEntries,
  currentFileName,
}: SuggestionsProps) => {
  const [entries, setEntries] = useState(initialEntries);
  const loadIdiomSummaries = useLoadIdiomSummaries();
  const {
    mutate: shuffle,
    isPending,
    isError,
  } = useMutation({
    mutationFn: loadIdiomSummaries,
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
        <ButtonLink href={addresses.idioms.path} variant="link">
          睇多啲
          <IconArrowRight />
        </ButtonLink>
      </div>
    </Section>
  );
};
