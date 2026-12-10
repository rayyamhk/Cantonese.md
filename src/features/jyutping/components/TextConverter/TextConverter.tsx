import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LoadFailure } from '@/components/LoadFailure';
import { Link } from '@/components/ui/Link';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { Typography } from '@/components/ui/Typography';
import {
  convert,
  type Choices,
} from '@/features/jyutping/lib/jyutpingConversion';
import { jyutpingConverterQuery } from '@/lib/jyutpingConverterQuery';
import { PlainLine } from './PlainLine';
import { RubyView } from './RubyView';

export const MAX_LENGTH = 500;

// Counts characters, not the UTF-16 units of a textarea's maxLength, so that a
// rare character such as 𠝹 counts once
const toCharacters = (text: string) => Array.from(text);

const noChoices: Choices = new Map();

// 粵拼轉換器: any text into Jyutping, as it is typed
export const TextConverter = () => {
  const [text, setText] = useState('');
  const [choices, setChoices] = useState<Choices>(noChoices);
  // Loads as soon as the page opens, since the page is for nothing else
  const {
    data: converter,
    isError,
    isFetching,
    refetch,
  } = useQuery(jyutpingConverterQuery);

  const length = toCharacters(text).length;
  const conversion =
    converter && text ? convert(text, converter, choices) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Textarea
          aria-label="要轉換嘅文字"
          placeholder="例如：我哋去銀行攞錢，跟住去行街。"
          value={text}
          onChange={(event) => {
            setText(
              toCharacters(event.target.value).slice(0, MAX_LENGTH).join(''),
            );
            // A choice would land on another character once the text moves
            setChoices(noChoices);
          }}
          className="min-h-32 text-lg md:text-lg"
        />
        <Typography variant="muted" className="self-end tabular-nums">
          {length}/{MAX_LENGTH}
        </Typography>
      </div>
      {isError && !converter ? (
        <div className="flex flex-col items-center gap-4">
          <LoadFailure retry={() => void refetch()} isRetrying={isFetching} />
        </div>
      ) : (
        text &&
        (conversion ? (
          <div className="flex flex-col gap-4">
            <RubyView
              segments={conversion.segments}
              onChoose={(index, reading) =>
                setChoices((current) => new Map(current).set(index, reading))
              }
            />
            <PlainLine line={conversion.plainLine} />
            <Typography variant="muted">
              粵拼由{' '}
              <Link
                href="https://github.com/CanCLID/to-jyutping"
                className="underline underline-offset-4"
              >
                to-jyutping
              </Link>{' '}
              自動轉換，未必準確。撳有底線嘅字可以揀其他讀音。
            </Typography>
          </div>
        ) : (
          <div className="flex flex-col gap-4" aria-busy>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ))
      )}
    </div>
  );
};
