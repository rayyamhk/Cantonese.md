// The readings of each character that 粵拼Ladder accepts, made from the
// character list of rime-cantonese by `pnpm update:readings`, which writes
// them to public/api/accepted-readings.json. The list labels every reading by
// how common it is, and leaves out 懶音 forms such as lei5 for 你, so the
// ladder takes only what it marks 預設 or 常用, as one syllable and not a
// changed tone, plus the site's own additions.

// A character mapped to its accepted readings
export type AcceptedReadings = Record<string, string[]>;

// A reading that the list marks 罕見 but readers say every day, with a word
// that uses it
export type ReadingAddition = {
  character: string;
  reading: string;
  example: string;
};

export const readingAdditions: ReadingAddition[] = [
  { character: '聽', reading: 'ting1', example: '聽日' },
  { character: '拎', reading: 'ning1', example: '拎嘢' },
];

const HEADER = 'char,jyutping,pron_rank,tone_var,literary_vernacular,comment';

// The labels of the list, as its README sets them out
const RANKS = ['預設', '常用', '罕見', '棄用'];
const TONE_VARIATIONS = ['', '本調', '變調'];
const LITERARY_VERNACULAR = ['', '文讀', '白讀'];

const SYLLABLE = /^[a-z]+[1-6]$/;
const READING = /^[a-z]+[1-6]( [a-z]+[1-6])*$/;

type Row = {
  character: string;
  reading: string;
  rank: string;
  toneVariation: string;
};

// The rows of the list, or an error that names the first line it cannot read
const parseRows = (list: string): Row[] => {
  const lines = list.split('\n');
  if (lines.at(-1) === '') {
    lines.pop();
  }

  if (lines[0] !== HEADER) {
    throw new Error(`The first line should be "${HEADER}"`);
  }

  return lines.slice(1).map((line, index) => {
    const lineNumber = index + 2;
    const [
      character = '',
      reading = '',
      rank = '',
      toneVariation = '',
      literaryVernacular = '',
      ...rest
    ] = line.split(',');
    if (rest.length !== 1) {
      throw new Error(`Line ${lineNumber} should have 6 fields: ${line}`);
    }

    if ([...character].length !== 1) {
      throw new Error(`Line ${lineNumber} should start with one character`);
    }
    if (!READING.test(reading)) {
      throw new Error(
        `Line ${lineNumber} has a reading that is not Jyutping: ${reading}`,
      );
    }
    for (const [name, value, allowed] of [
      ['pron_rank', rank, RANKS],
      ['tone_var', toneVariation, TONE_VARIATIONS],
      ['literary_vernacular', literaryVernacular, LITERARY_VERNACULAR],
    ] as const) {
      if (!allowed.includes(value)) {
        throw new Error(`Line ${lineNumber} has an unknown ${name}: ${value}`);
      }
    }

    return { character, reading, rank, toneVariation };
  });
};

const isAccepted = ({ reading, rank, toneVariation }: Row) =>
  (rank === '預設' || rank === '常用') &&
  toneVariation !== '變調' &&
  SYLLABLE.test(reading);

// Throws when the list can't be read, or an addition isn't a 罕見 reading in
// it, so that a typo can't invent a reading
export const acceptedReadings = (
  list: string,
  additions: ReadingAddition[],
): AcceptedReadings => {
  const rows = parseRows(list);
  const readings: AcceptedReadings = {};

  for (const row of rows.filter(isAccepted)) {
    (readings[row.character] ??= []).push(row.reading);
  }

  for (const { character, reading } of additions) {
    const isRare = rows.some(
      (row) =>
        row.character === character &&
        row.reading === reading &&
        row.rank === '罕見',
    );
    if (!isRare) {
      throw new Error(
        `An addition must be a 罕見 reading in the list: ${character} ${reading}`,
      );
    }
    (readings[character] ??= []).push(reading);
  }

  return readings;
};
