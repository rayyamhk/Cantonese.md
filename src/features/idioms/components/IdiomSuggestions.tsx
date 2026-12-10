import { useState } from 'react';
import { IconArrowRight, IconRefresh } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { IdiomCardGrid } from '@/features/idioms/components/IdiomCardGrid';
import { useLoadIdiomSummaries } from '@/features/idioms/hooks/useIdiomSummaries';
import { sampleSuggestions } from '@/features/idioms/lib/entrySelection';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { addresses } from '@/lib/addresses';

type IdiomSuggestionsProps = {
  initialEntries: Idiom[];
  currentFileName?: string;
};

// Next.js keeps the state of a page when moving from one idiom to another.
// The key discards it, so that each idiom starts with its own suggestions.
export const IdiomSuggestions = (props: IdiomSuggestionsProps) => (
  <SuggestionsSection key={props.currentFileName} {...props} />
);

const SuggestionsSection = ({
  initialEntries,
  currentFileName,
}: IdiomSuggestionsProps) => {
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
      title="歇後語"
      subtitle="細味歇後語，感受粵語嘅智慧同幽默。"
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
        <IdiomCardGrid idioms={entries} isBusy={isPending} />
        {isError && <LoadFailure />}
        <ButtonLink href={addresses.idioms.path} variant="link">
          睇多啲
          <IconArrowRight />
        </ButtonLink>
      </div>
    </Section>
  );
};
