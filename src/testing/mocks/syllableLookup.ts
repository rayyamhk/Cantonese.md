import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  buildSyllableDictionary,
  createSyllableLookup,
  type ShownCharacters,
} from '@/features/jyutping/lib/syllables';

// What a syllable dictionary of these readings answers. It lists the syllables
// as the readings first give them, not sorted as the real file does, so that a
// test chooses the order of a character's readings.
export const createTestLookup = (
  readings: AcceptedReadings,
  shownCharacters: ShownCharacters = {},
) => {
  const dictionary = buildSyllableDictionary(readings, shownCharacters);
  return createSyllableLookup(
    Object.fromEntries(
      [...new Set(Object.values(readings).flat())].map((syllable) => [
        syllable,
        dictionary[syllable]!,
      ]),
    ),
  );
};
