import type { Segment } from '@/features/jyutping/lib/jyutpingConversion';

// The text as typed, line breaks and all, with a reading over each character.
// Screen readers read the characters, and find the readings in the plain line.
export const RubyView = ({ segments }: { segments: Segment[] }) => (
  <p className="text-2xl leading-[2.6] break-words whitespace-pre-wrap">
    {segments.map((segment, position) =>
      segment.type === 'text' ? (
        <span key={position}>{segment.text}</span>
      ) : (
        <ruby key={position} className="mx-[0.15em]">
          {segment.character}
          <rt
            aria-hidden
            className="text-muted-foreground pb-[0.3em] text-[max(0.6em,11px)]"
          >
            {segment.reading}
          </rt>
        </ruby>
      ),
    )}
  </p>
);
