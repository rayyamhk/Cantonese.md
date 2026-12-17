import { Ruby, RubyReading } from '@/components/Ruby';
import { Typography } from '@/components/ui/Typography';
import type { Segment } from '@/features/jyutpingConverter/lib/jyutpingConversion';

// The text as typed, line breaks and all, with a reading over each character.
// Screen readers read the characters, and find the readings in the plain line.
export const RubyView = ({ segments }: { segments: Segment[] }) => (
  <Typography className="text-2xl/ruby md:text-3xl/ruby wrap-break-word whitespace-pre-wrap">
    {segments.map((segment, position) =>
      segment.type === 'text' ? (
        <span key={position}>{segment.text}</span>
      ) : (
        <Ruby key={position}>
          {segment.character}
          <RubyReading>{segment.reading}</RubyReading>
        </Ruby>
      ),
    )}
  </Typography>
);
