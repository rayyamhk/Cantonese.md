// End-of-game Cantonese learning breakdown and spoiler-free share text for
// 粵拼Wordle: homophones from accepted-readings.json, minimal pairs and tone
// family from ladderSyllables, and emoji grid sharing.

import { addresses, githubAddresses } from '@/lib/addresses';
import { siteName } from '@/lib/pageSeo';
import { describeDate } from './dailySchedule';
import {
  type TileStatus,
  WORDLE_MAX_GUESSES,
  type WordleDictionary,
  type WordleState,
} from './jyutpingWordle';
import type { LadderSyllables } from './ladderMap';
import { ladderSyllables } from './ladderSyllables';
import { joinParts, splitSyllable } from './syllableParts';
import type { WordleTarget } from './wordleSchedule';

export type MinimalPair = {
  character: string;
  syllable: string;
  label: string;
};

// Homophone examples for today's target: featured character first, followed by
// additional readings from accepted-readings.json (CJK Basic block prioritized
// by buildWordleDictionary).
export const getWordleHomophones = (
  target: WordleTarget,
  dictionary: WordleDictionary,
  limit = 8,
): string[] => {
  const others = (
    dictionary.syllableCharacters.get(target.syllable) ?? []
  ).filter((character) => character !== target.character);
  return [target.character, ...others].slice(0, limit);
};

// Same initial + final across other tones (1–6), drawn from ladderSyllables
export const getToneFamily = (
  target: WordleTarget,
  table: LadderSyllables = ladderSyllables,
): WordleTarget[] => {
  const parts = splitSyllable(target.syllable);
  const family: WordleTarget[] = [];
  for (const tone of ['1', '2', '3', '4', '5', '6']) {
    if (tone === parts.tone) {
      continue;
    }
    const syllable = joinParts({ ...parts, tone });
    const character = Object.hasOwn(table, syllable)
      ? table[syllable]
      : undefined;
    if (character) {
      family.push({ character, syllable });
    }
  }
  return family;
};

const ASPIRATION_PARTNERS: Record<string, string> = {
  b: 'p',
  p: 'b',
  d: 't',
  t: 'd',
  g: 'k',
  k: 'g',
  gw: 'kw',
  kw: 'gw',
  z: 'c',
  c: 'z',
};

const CODA_SWAPS: Array<[string, string]> = [
  ['ng', 'n'],
  ['n', 'ng'],
  ['n', 'm'],
  ['m', 'n'],
  ['k', 't'],
  ['t', 'k'],
  ['t', 'p'],
  ['p', 't'],
];

const NL_PARTNERS: Record<string, string> = {
  n: 'l',
  l: 'n',
};

// Confusable Cantonese finals (mirroring commonMistakes.ts)
const FINAL_CONTRASTS: Record<string, readonly string[]> = {
  oeng: ['ong', 'ung', 'eng'],
  oek: ['ok', 'ek'],
  ung: ['ong'],
  ong: ['ung', 'oeng'],
  ing: ['eng'],
  eng: ['ing', 'oeng'],
  ik: ['ek'],
  ek: ['ik', 'oek'],
  eoi: ['ui'],
  ui: ['eoi'],
  eon: ['un'],
  un: ['eon'],
  eot: ['ut'],
  ut: ['eot'],
  au: ['ou'],
  ou: ['au'],
};

const swapFinalCoda = (final: string, from: string, to: string) => {
  if (from === 'n' && final.endsWith('ng')) {
    return undefined;
  }
  return final.endsWith(from)
    ? `${final.slice(0, -from.length)}${to}`
    : undefined;
};

// Everyday minimal pairs from ladderSyllables, prioritizing pedagogical
// contrasts: vowel length (aa↔a), coda (-n/-ng, -t/-k, -m/-n), aspiration,
// and n/l initials.
export const getWordleMinimalPairs = (
  target: WordleTarget,
  table: LadderSyllables = ladderSyllables,
  limit = 4,
): MinimalPair[] => {
  const parts = splitSyllable(target.syllable);
  const candidates: Array<{ syllable: string; label: string }> = [];

  // 1. Vowel length contrast (aa ↔ a)
  if (/^aa.+/.test(parts.final)) {
    candidates.push({
      syllable: joinParts({
        ...parts,
        final: parts.final.replace(/^aa/, 'a'),
      }),
      label: '長短元音',
    });
  } else if (/^a[^a]/.test(parts.final)) {
    candidates.push({
      syllable: joinParts({
        ...parts,
        final: parts.final.replace(/^a/, 'aa'),
      }),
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
    const character = Object.hasOwn(table, syllable)
      ? table[syllable]
      : undefined;
    if (character) {
      seen.add(syllable);
      pairs.push({ character, syllable, label });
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
