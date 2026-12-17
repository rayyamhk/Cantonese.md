import { useRef, useState } from 'react';
import { IconCopy, IconLanguage, IconX } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { CopyButton } from '@/components/CopyButton';
import { JyutpingAccuracyNote } from '@/components/JyutpingAccuracyNote';
import { ListenButton } from '@/components/ListenButton';
import { LoadFailure } from '@/components/LoadFailure';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { Typography } from '@/components/ui/Typography';
import {
  convert,
  type Conversion,
} from '@/features/jyutpingConverter/lib/jyutpingConversion';
import { jyutpingConverterQuery } from '@/lib/jyutpingConverterQuery';
import { RubyView } from './RubyView';

const MAX_LENGTH = 500;

// Everyday sentences to try, the second with 行 read two ways
const examples = [
  '早晨！食咗早餐未呀？',
  '我哋去銀行攞錢，跟住去行街。',
  '佢講嘢好得意，成日搞到我哋笑到碌地。',
];

// Counts characters, not the UTF-16 units of a textarea's maxLength, so that a
// rare character such as 𠝹 counts once
const toCharacters = (text: string) => Array.from(text);

const limit = (text: string) =>
  toCharacters(text).slice(0, MAX_LENGTH).join('');

// 粵拼轉換器: any text into Jyutping, as it is typed
export const JyutpingConverter = () => {
  const [text, setText] = useState('');
  const textBoxRef = useRef<HTMLTextAreaElement>(null);
  // Loads as soon as the page opens, since the page is for nothing else
  const {
    data: converter,
    isError,
    isFetching,
    refetch,
  } = useQuery(jyutpingConverterQuery);

  const conversion = converter && text ? convert(text, converter) : null;
  const syllables = conversion
    ? conversion.segments
        .filter((segment) => segment.type === 'character')
        .map(({ reading }) => reading)
    : [];

  const clear = () => {
    setText('');
    textBoxRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="focus-within:ring-ring/40 gap-4 transition-shadow focus-within:ring-3">
        <CardContent>
          <Textarea
            ref={textBoxRef}
            aria-label="要轉換嘅文字"
            placeholder="打或者貼啲中文落嚟…"
            value={text}
            onChange={(event) => setText(limit(event.target.value))}
            className="min-h-36 rounded-none border-0 bg-transparent p-0 text-lg shadow-none focus-visible:ring-0 md:text-xl dark:bg-transparent"
          />
        </CardContent>
        <CardFooter className="flex-wrap justify-between gap-3 border-t">
          {text ? (
            <Button variant="ghost" size="sm" onClick={clear}>
              <IconX />
              清除
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Typography variant="muted">試吓：</Typography>
              {examples.map((example) => (
                <Button
                  key={example}
                  variant="outline"
                  size="sm"
                  onClick={() => setText(example)}
                >
                  {example}
                </Button>
              ))}
            </div>
          )}
          <Typography variant="muted" className="ml-auto tabular-nums">
            {toCharacters(text).length}/{MAX_LENGTH}
          </Typography>
        </CardFooter>
      </Card>

      <Card className="gap-5">
        <CardHeader>
          <Typography as="h2" variant="h5">
            轉換結果
          </Typography>
          {conversion && (
            <CardAction className="flex items-center gap-2">
              <ListenButton
                syllables={syllables}
                pace="sentence"
                pressAgain="stop"
                variant="outline"
                size="sm"
              >
                聽讀音
              </ListenButton>
              <CopyButton
                text={conversion.plainLine}
                icon={<IconCopy />}
                variant="outline"
                size="sm"
              >
                複製
              </CopyButton>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          {isError && !converter ? (
            <div className="flex flex-col items-center gap-4 py-6">
              <LoadFailure
                retry={() => void refetch()}
                isRetrying={isFetching}
              />
            </div>
          ) : !text ? (
            <EmptyResult />
          ) : conversion ? (
            <Result conversion={conversion} />
          ) : (
            <div className="flex flex-col gap-4" aria-busy>
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}
        </CardContent>
        {conversion && (
          <CardFooter className="border-t">
            <JyutpingAccuracyNote />
          </CardFooter>
        )}
      </Card>
    </div>
  );
};

const EmptyResult = () => (
  <div className="flex flex-col items-center gap-3 py-8 text-center">
    <div className="bg-muted text-muted-foreground grid size-12 place-items-center rounded-full">
      <IconLanguage />
    </div>
    <Typography variant="muted">打咗字，粵拼就會喺度出。</Typography>
  </div>
);

const Result = ({ conversion }: { conversion: Conversion }) => (
  <div className="flex flex-col gap-5">
    <RubyView segments={conversion.segments} />
    {/* The Jyutping alone, as it's copied */}
    <Typography className="bg-muted/60 rounded-2xl px-4 py-3 font-mono leading-relaxed wrap-break-word whitespace-pre-wrap">
      {conversion.plainLine}
    </Typography>
  </div>
);
