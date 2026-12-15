// The readings of each character that 粵拼Ladder and Jyutdle accept, made
// from the character list of rime-cantonese by `pnpm update:readings`, which
// writes them into public/api/syllables.json. The list labels every reading by
// how common it is, and leaves out 懶音 forms such as lei5 for 你, so the games
// take only what it marks 預設 or 常用, as one syllable, plus the site's own
// additions and each syllable's shown character, minus a few spellings left
// out. A changed tone counts like any other reading, such as 話 waa2 in 廣東話.

// A character mapped to its accepted readings
export type AcceptedReadings = Record<string, string[]>;

// A reading that the site adds on top of rime-cantonese's 預設 and 常用 list
export type ReadingAddition = {
  character: string;
  reading: string;
};

// An addition that is not a 罕見 reading in the list, and why
export type AdditionWarning = {
  character: string;
  reading: string;
  reason: string; // Such as "already accepted", 棄用, or "not in the list"
};

export const readingAdditions: ReadingAddition[] = [
  { character: '聽', reading: 'ting1' },
  { character: '拎', reading: 'ning1' },
  { character: '篋', reading: 'gip1' },
  { character: '輕', reading: 'heng1' },
  { character: '啃', reading: 'kang2' },
  { character: '鋪', reading: 'pou2' },
  { character: '掕', reading: 'lang3' },
  { character: '婆', reading: 'po2' },
];

// Syllables the site leaves out, even if rime-cantonese, readingAdditions, or a
// shown character gives them. Standard Jyutping never has a short `a` alone, so
// 粵拼對照表 can't build these; each character already has an accepted spelling
// the table can build (㗎 gaa3, 嘎 gaa4, 嘞 laak3/lak3, 嚹 laa4).
export const excludedSyllables: readonly string[] = [
  'ga3',
  'ga4',
  'la3',
  'la4',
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

const isAccepted = ({ reading, rank }: Row) =>
  (rank === '預設' || rank === '常用') && SYLLABLE.test(reading);

const describeListStatus = (
  rows: Row[],
  character: string,
  reading: string,
) => {
  const row = rows.find(
    (row) => row.character === character && row.reading === reading,
  );
  if (!row) {
    return 'not in the list';
  }
  return [row.rank, row.toneVariation]
    .filter((label) => ['罕見', '棄用', '變調'].includes(label))
    .join('、');
};

// Throws when the list can't be read, or an addition is not one character and
// a Jyutping syllable. Additions not marked 罕見 in the list are still kept,
// and returned as warnings for a person to check for typos.
export const acceptedReadings = (
  list: string,
  additions: ReadingAddition[],
): { readings: AcceptedReadings; warnings: AdditionWarning[] } => {
  const rows = parseRows(list);
  const readings: AcceptedReadings = {};
  const warnings: AdditionWarning[] = [];

  for (const row of rows.filter(isAccepted)) {
    (readings[row.character] ??= []).push(row.reading);
  }

  for (const { character, reading } of additions) {
    if (!SYLLABLE.test(reading) || [...character].length !== 1) {
      throw new Error(
        `An addition must be one character and its syllable: ${character} ${reading}`,
      );
    }

    const own = readings[character] ?? [];
    if (own.includes(reading)) {
      warnings.push({ character, reading, reason: 'already accepted' });
      continue;
    }

    const isRare = rows.some(
      (row) =>
        row.character === character &&
        row.reading === reading &&
        row.rank === '罕見',
    );
    if (!isRare) {
      warnings.push({
        character,
        reading,
        reason: describeListStatus(rows, character, reading),
      });
    }
    (readings[character] ??= []).push(reading);
  }

  return { readings, warnings };
};

// A reading that only a shown character gives, and why the list does not
export type MergedReading = {
  character: string;
  reading: string;
  reason: string; // Such as 罕見, 罕見、變調 or "not in the list"
};

// Adds each shown character from the syllable dictionary, read as the syllable
// it stands for, where the list does not accept that reading. The shown
// character wins over the list, so a typo makes a reading: whoever runs this
// reviews what it merged.
export const mergeShownReadings = (
  list: string,
  readings: AcceptedReadings,
  shownCharacters: Record<string, string | null>,
): { readings: AcceptedReadings; merged: MergedReading[] } => {
  const rows = parseRows(list);
  const all = { ...readings };
  const merged: MergedReading[] = [];

  for (const [reading, character] of Object.entries(shownCharacters)) {
    if (character === null) {
      continue;
    }
    if (!SYLLABLE.test(reading) || [...character].length !== 1) {
      throw new Error(
        `The syllable dictionary has an entry that is not one character and its syllable: ${reading} ${character}`,
      );
    }
    const own = all[character] ?? [];
    if (own.includes(reading)) {
      continue;
    }

    all[character] = [...own, reading];
    merged.push({
      character,
      reading,
      reason: describeListStatus(rows, character, reading),
    });
  }

  return { readings: all, merged };
};

// Drops excluded syllables from every character's readings, omitting any
// character left with none.
export const excludeSyllables = (
  readings: AcceptedReadings,
  excluded: readonly string[],
): AcceptedReadings => {
  const excludedSet = new Set(excluded);
  const kept: AcceptedReadings = {};

  for (const [character, own] of Object.entries(readings)) {
    const remaining = own.filter((syllable) => !excludedSet.has(syllable));
    if (remaining.length > 0) {
      kept[character] = remaining;
    }
  }

  return kept;
};
