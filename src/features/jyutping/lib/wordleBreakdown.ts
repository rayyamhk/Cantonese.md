// End-of-game Cantonese learning breakdown and spoiler-free share text for
// 粵拼Wordle: homophones, minimal pairs and tone family from the syllable
// dictionary, and emoji grid sharing.

import { addresses, githubAddresses } from '@/lib/addresses';
import { siteName } from '@/lib/pageSeo';
import {
  explainCloseSyllable,
  findMistakes,
  isStoppedToneMistake,
  type Mistake,
  SOUND_CONTRASTS,
  swapVowelLength,
  TONE_EXAMPLES,
} from './commonMistakes';
import { describeDate } from './dailySchedule';
import {
  type TileStatus,
  WORDLE_MAX_GUESSES,
  type WordleDictionary,
  type WordleGuess,
  type WordleState,
} from './jyutpingWordle';
import { joinParts, splitSyllable } from './syllableParts';
import { getShownCharacter, type ShownCharacters } from './syllables';
import type { WordleTarget } from './wordleSchedule';

export type MinimalPair = {
  character: string;
  syllable: string;
  label: string;
  reason?: string;
};

export type CloseGuessNote = {
  guesses: string[];
  explanation: string;
};

const formatCloseGuessExplanation = (
  mistake: Mistake,
  target: WordleTarget,
): string => {
  if (
    mistake.kind !== 'tone' ||
    isStoppedToneMistake(target.syllable, mistake.to)
  ) {
    return mistake.explanation;
  }
  if (TONE_EXAMPLES[mistake.from] === target.character) {
    return `「${target.character}」係第 ${mistake.from} 聲。`;
  }
  return `「${target.character}」${mistake.explanation}`;
};

// Explains each close guess the player made (same letters, or letters explained
// by common mistakes), grouping guesses that share an explanation in guessed
// order, like 粵拼練習 does.
export const getCloseGuessNotes = (
  guesses: readonly WordleGuess[],
  target: WordleTarget,
): CloseGuessNote[] => {
  const entries = guesses.flatMap(({ syllable }) =>
    explainCloseSyllable(syllable, target.syllable).map((mistake) => ({
      syllable,
      explanation: formatCloseGuessExplanation(mistake, target),
    })),
  );
  return [...Map.groupBy(entries, ({ explanation }) => explanation)].map(
    ([explanation, group]) => ({
      guesses: [...new Set(group.map(({ syllable }) => syllable))],
      explanation,
    }),
  );
};

let big5Level1Cache: Set<string> | undefined;

// Big5's first level: 5,401 frequently used traditional characters (bytes
// 0xA440 to 0xC67E). Built lazily via TextDecoder('big5') so no extra data
// file is needed in the browser or Node.
const getBig5Level1 = (): Set<string> => {
  if (big5Level1Cache) {
    return big5Level1Cache;
  }
  const bytes: number[] = [];
  for (let hi = 0xa4; hi <= 0xc6; hi++) {
    for (let lo = 0x40; lo <= 0x7e; lo++) {
      bytes.push(hi, lo);
    }
    if (hi < 0xc6) {
      for (let lo = 0xa1; lo <= 0xfe; lo++) {
        bytes.push(hi, lo);
      }
    }
  }
  const decoded = new TextDecoder('big5').decode(new Uint8Array(bytes));
  big5Level1Cache = new Set([...decoded].filter((ch) => ch !== '\ufffd'));
  return big5Level1Cache;
};

// Homophone examples for today's target: featured character first (even if
// outside Big5 level 1), followed by everyday homophones in Big5's first level.
export const getWordleHomophones = (
  target: WordleTarget,
  dictionary: WordleDictionary,
  limit = 8,
): string[] => {
  const everyday = getBig5Level1();
  const others = (
    dictionary.syllableCharacters.get(target.syllable) ?? []
  ).filter(
    (character) => character !== target.character && everyday.has(character),
  );
  return [target.character, ...others].slice(0, limit);
};

// Same initial + final across other tones (1–6), drawn from shown characters
export const getToneFamily = (
  target: WordleTarget,
  shownCharacters: ShownCharacters,
): WordleTarget[] => {
  const parts = splitSyllable(target.syllable);
  const family: WordleTarget[] = [];
  for (const tone of ['1', '2', '3', '4', '5', '6']) {
    if (tone === parts.tone) {
      continue;
    }
    const syllable = joinParts({ ...parts, tone });
    const character = getShownCharacter(syllable, shownCharacters);
    if (character) {
      family.push({ character, syllable });
    }
  }
  return family;
};

const toPartnerMap = (
  pairs: ReadonlyArray<readonly [string, string]>,
): Record<string, string> =>
  Object.fromEntries(
    pairs.flatMap(([a, b]) => [
      [a, b],
      [b, a],
    ]),
  );

const ASPIRATION_PARTNERS = toPartnerMap(SOUND_CONTRASTS.aspiration);
const NL_PARTNERS = toPartnerMap(SOUND_CONTRASTS.nl);

// Extra contrasts useful to teach in 粵拼Wordle that are not common spelling
// or 懶音 mistakes in commonMistakes.ts (adding them there would change
// 粵拼練習's mistake checks).
const TEACHING_CODA_CONTRASTS: ReadonlyArray<readonly [string, string]> = [
  ['t', 'p'],
];

const CODA_SWAPS: Array<[string, string]> = [
  ...SOUND_CONTRASTS.codas,
  ...TEACHING_CODA_CONTRASTS,
].flatMap(([a, b]): Array<[string, string]> => [
  [a, b],
  [b, a],
]);

const TEACHING_FINAL_CONTRASTS: Record<string, readonly string[]> = {
  oeng: ['ong', 'ung', 'eng'],
  oek: ['ok', 'ek'],
  ong: ['oeng'],
  eng: ['oeng'],
  ek: ['oek'],
};

const FINAL_CONTRASTS: Record<string, string[]> = (() => {
  const map: Record<string, string[]> = {};
  const add = (from: string, to: string) => {
    map[from] ??= [];
    if (!map[from].includes(to)) {
      map[from].push(to);
    }
  };
  for (const [a, b] of SOUND_CONTRASTS.finals) {
    add(a, b);
    add(b, a);
  }
  for (const [from, extras] of Object.entries(TEACHING_FINAL_CONTRASTS)) {
    for (const to of extras) {
      add(from, to);
    }
  }
  return map;
})();

const swapFinalCoda = (final: string, from: string, to: string) => {
  if (from === 'n' && final.endsWith('ng')) {
    return undefined;
  }
  return final.endsWith(from)
    ? `${final.slice(0, -from.length)}${to}`
    : undefined;
};

const findMinimalPairReason = (
  targetSyllable: string,
  pairSyllable: string,
): string | undefined =>
  findMistakes(pairSyllable, targetSyllable)[0]?.explanation ??
  findMistakes(targetSyllable, pairSyllable)[0]?.explanation;

// Everyday minimal pairs from shown characters, prioritizing pedagogical
// contrasts: vowel length (aa↔a), coda (-n/-ng, -t/-k, -m/-n), aspiration,
// and n/l initials.
export const getWordleMinimalPairs = (
  target: WordleTarget,
  shownCharacters: ShownCharacters,
  limit = 4,
): MinimalPair[] => {
  const parts = splitSyllable(target.syllable);
  const candidates: Array<{ syllable: string; label: string }> = [];

  // 1. Vowel length contrast (aa ↔ a)
  const swappedVowel = swapVowelLength(parts.final);
  if (swappedVowel) {
    candidates.push({
      syllable: joinParts({ ...parts, final: swappedVowel }),
      label: '長短元音',
    });
  }

  // 2. Coda contrasts (-n/-ng, -m/-n, -t/-k, -t/-p)
  for (const [from, to] of CODA_SWAPS) {
    const swapped = swapFinalCoda(parts.final, from, to);
    if (swapped) {
      candidates.push({
        syllable: joinParts({ ...parts, final: swapped }),
        label: '韻尾對比',
      });
    }
  }

  // 3. Aspiration initial contrast (b/p, d/t, g/k, gw/kw, z/c)
  const aspirationPartner = ASPIRATION_PARTNERS[parts.initial];
  if (aspirationPartner) {
    candidates.push({
      syllable: joinParts({ ...parts, initial: aspirationPartner }),
      label: '送氣對比',
    });
  }

  // 4. n/l contrast
  const nlPartner = NL_PARTNERS[parts.initial];
  if (nlPartner) {
    candidates.push({
      syllable: joinParts({ ...parts, initial: nlPartner }),
      label: 'n／l 對比',
    });
  }

  // 5. Confusable final contrast (e.g. oeng↔ong, ung↔ong, eoi↔ui, au↔ou)
  for (const contrastFinal of FINAL_CONTRASTS[parts.final] ?? []) {
    candidates.push({
      syllable: joinParts({ ...parts, final: contrastFinal }),
      label: '韻母對比',
    });
  }

  const pairs: MinimalPair[] = [];
  const seen = new Set<string>([target.syllable]);

  for (const { syllable, label } of candidates) {
    if (pairs.length >= limit || seen.has(syllable)) {
      continue;
    }
    const character = getShownCharacter(syllable, shownCharacters);
    if (character) {
      seen.add(syllable);
      const reason = findMinimalPairReason(target.syllable, syllable);
      pairs.push(
        reason
          ? { character, syllable, label, reason }
          : { character, syllable, label },
      );
    }
  }

  return pairs;
};

const SHARE_SQUARES: Record<TileStatus, string> = {
  correct: '🟩',
  present: '🟨',
  absent: '⬜',
};

export const getWordleShareText = (day: string, state: WordleState) => {
  const score =
    state.status === 'won'
      ? `${state.guesses.length}/${WORDLE_MAX_GUESSES}`
      : `X/${WORDLE_MAX_GUESSES}`;
  const grid = state.guesses.map(({ tiles }) =>
    tiles.map(({ status }) => SHARE_SQUARES[status]).join(''),
  );

  return [
    `粵拼Wordle | ${siteName}`,
    `${describeDate(day)}・${score}`,
    ...grid,
    addresses.jyutpingWordle.shareUrl,
  ].join('\n');
};

export const getWordleReportUrl = (target: WordleTarget) =>
  githubAddresses.newIssue({
    template: 'jyutping_error.md',
    title: `粵拼錯誤：${target.character} ${target.syllable}`,
    body: [
      `顯示嘅粵拼：${target.character} ${target.syllable}，`,
      '正確嘅粵拼：，',
      '出處：粵拼Wordle。',
    ].join('\n'),
  });
