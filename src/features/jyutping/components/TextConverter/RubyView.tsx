import type { Segment } from '@/features/jyutping/lib/jyutpingConversion';
import { CharacterRuby } from './CharacterRuby';
import { ReadingChoice } from './ReadingChoice';

type RubyViewProps = {
  segments: Segment[];
  onChoose: (index: number, reading: string) => void;
};

// The text as typed, line breaks and all, with a reading over each character
export const RubyView = ({ segments, onChoose }: RubyViewProps) => (
  <p className="text-2xl leading-[2.6] break-words whitespace-pre-wrap">
    {segments.map((segment, position) => {
      if (segment.type === 'text') {
        return <span key={position}>{segment.text}</span>;
      }

      return segment.candidates.length > 1 ? (
        <ReadingChoice
          key={segment.index}
          segment={segment}
          onChoose={onChoose}
        />
      ) : (
        <CharacterRuby
          key={segment.index}
          character={segment.character}
          reading={segment.reading}
        />
      );
    })}
  </p>
);
