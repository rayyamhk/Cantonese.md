// Rules of Jyutdle: syllable dictionary, letter + Yin/Yang tone evaluation,
// slot-aware input, duplicate checks, and keyboard coloring. Pure data/rules
// only — no React, no DOM, no storage.

import { type ToneGroup, TONES } from '@/features/jyutping/lib/syllableParts';
import type {
  ShownCharacters,
  SyllableDictionary,
} from '@/features/jyutping/lib/syllables';

export const JYUTDLE_MAX_GUESSES = 6;

// The four English letters that never appear in LSHK Jyutping
const UNUSED_LETTERS = new Set(['q', 'r', 'v', 'x']);

export const TONE_GROUP_LABELS: Record<ToneGroup, string> = {
  yin: '陰',
  yang: '陽',
};

export type TileStatus = 'correct' | 'present' | 'absent';

type TileEvaluation = {
  char: string;
  status: TileStatus;
  isTone: boolean;
  toneGroup?: ToneGroup;
};

export type JyutdleGuess = {
  syllable: string;
  tiles: TileEvaluation[];
};

// A day's character and the syllable to spell, such as 餐 caan1
export type JyutdleTarget = {
  character: string;
  syllable: string;
};

type JyutdleStatus = 'playing' | 'won' | 'lost';

export type JyutdleState = {
  target: JyutdleTarget;
  guesses: JyutdleGuess[];
  status: JyutdleStatus;
  assisted?: boolean;
};

export type JyutdleDictionary = {
  validSyllables: Set<string>;
  // Every character that reads a syllable, CJK Basic block first
  syllableCharacters: Map<string, string[]>;
  // Valid tones (sorted 1..6) for a given letter base, such as caan → ['1','2','3','4','6']
  byLetters: Map<string, string[]>;
  // Each syllable's shown character (or null when rare)
  shownCharacters: ShownCharacters;
};

const isCjkBasic = (character: string) => {
  const code = character.codePointAt(0) ?? 0;
  return code >= 0x4e00 && code <= 0x9fff;
};

// Prefer CJK Unified Ideographs (U+4E00–U+9FFF) ahead of Extension A/B blocks
const orderCjkBasicFirst = (characters: Iterable<string>): string[] => {
  const basic: string[] = [];
  const extended: string[] = [];
  for (const ch of characters) {
    if (isCjkBasic(ch)) {
      basic.push(ch);
    } else {
      extended.push(ch);
    }
  }
  return [...basic, ...extended];
};

const buildByLetters = (validSyllables: Iterable<string>) => {
  const byLettersSet = new Map<string, Set<string>>();
  for (const syllable of validSyllables) {
    const letters = syllable.slice(0, -1);
    const tone = syllable.slice(-1);
    let tones = byLettersSet.get(letters);
    if (!tones) {
      tones = new Set<string>();
      byLettersSet.set(letters, tones);
    }
    tones.add(tone);
  }
  const byLetters = new Map<string, string[]>();
  for (const [letters, tones] of byLettersSet) {
    byLetters.set(letters, [...tones].sort());
  }
  return byLetters;
};

// Builds the dictionary directly from syllables.json, preserving each
// syllable's character order (CJK Basic block first) and its shown characters.
export const buildJyutdleDictionary = (
  syllables: SyllableDictionary,
): JyutdleDictionary => {
  const validSyllables = new Set<string>();
  const syllableCharacters = new Map<string, string[]>();
  const shownCharacters: ShownCharacters = {};

  for (const [syllable, { shown, characters }] of Object.entries(syllables)) {
    validSyllables.add(syllable);
    shownCharacters[syllable] = shown;
    syllableCharacters.set(syllable, orderCjkBasicFirst(characters));
  }

  return {
    validSyllables,
    syllableCharacters,
    byLetters: buildByLetters(validSyllables),
    shownCharacters,
  };
};

export const getToneGroup = (tone: string): ToneGroup =>
  TONES.find((example) => String(example.tone) === tone)?.group ?? 'yang';

// Evaluates a same-length guess against the target:
// - Letter slots (0..N-2): green/yellow/gray with duplicate counts
// - Tone slot (N-1): green exact, yellow same Yin/Yang register (1–3 vs 4–6),
//   gray opposite register
export const evaluateGuess = (
  guess: string,
  target: string,
): TileEvaluation[] => {
  const letterCount = target.length - 1;
  const guessLetters = guess.slice(0, letterCount);
  const targetLetters = target.slice(0, letterCount);

  const statuses: TileStatus[] = Array.from(
    { length: letterCount },
    () => 'absent',
  );
  const remaining = new Map<string, number>();

  // Pass 1: exact letter matches
  for (let i = 0; i < letterCount; i++) {
    const g = guessLetters[i]!;
    const t = targetLetters[i]!;
    if (g === t) {
      statuses[i] = 'correct';
    } else {
      remaining.set(t, (remaining.get(t) ?? 0) + 1);
    }
  }

  // Pass 2: misplaced letters respecting duplicate counts
  for (let i = 0; i < letterCount; i++) {
    if (statuses[i] === 'correct') {
      continue;
    }
    const g = guessLetters[i]!;
    const left = remaining.get(g) ?? 0;
    if (left > 0) {
      statuses[i] = 'present';
      remaining.set(g, left - 1);
    }
  }

  const letterTiles: TileEvaluation[] = statuses.map((status, i) => ({
    char: guessLetters[i]!,
    status,
    isTone: false,
  }));

  const guessTone = guess.slice(-1);
  const targetTone = target.slice(-1);
  const guessGroup = getToneGroup(guessTone);
  const targetGroup = getToneGroup(targetTone);
  const toneStatus: TileStatus =
    guessTone === targetTone
      ? 'correct'
      : guessGroup === targetGroup
        ? 'present'
        : 'absent';

  return [
    ...letterTiles,
    {
      char: guessTone,
      status: toneStatus,
      isTone: true,
      toneGroup: guessGroup,
    },
  ];
};

export const createJyutdle = (target: JyutdleTarget): JyutdleState => ({
  target,
  guesses: [],
  status: 'playing',
});

export type GuessRejection =
  'gameOver' | 'incomplete' | 'missingTone' | 'duplicate' | 'invalid';

type SubmitResult =
  | { accepted: true; state: JyutdleState; guess: JyutdleGuess }
  | { accepted: false; state: JyutdleState; reason: GuessRejection };

export const submitGuess = (
  state: JyutdleState,
  rawGuess: string,
  dictionary: JyutdleDictionary,
  options?: { assisted?: boolean },
): SubmitResult => {
  if (state.status !== 'playing') {
    return { accepted: false, state, reason: 'gameOver' };
  }

  const guess = rawGuess.toLowerCase();
  const expectedLength = state.target.syllable.length;

  if (guess.length === expectedLength - 1 && /^[a-z]+$/.test(guess)) {
    return { accepted: false, state, reason: 'missingTone' };
  }
  if (guess.length < expectedLength) {
    return { accepted: false, state, reason: 'incomplete' };
  }
  if (state.guesses.some((entry) => entry.syllable === guess)) {
    return { accepted: false, state, reason: 'duplicate' };
  }
  if (!dictionary.validSyllables.has(guess)) {
    return { accepted: false, state, reason: 'invalid' };
  }

  const evaluated: JyutdleGuess = {
    syllable: guess,
    tiles: evaluateGuess(guess, state.target.syllable),
  };
  const guesses = [...state.guesses, evaluated];
  const status: JyutdleStatus =
    guess === state.target.syllable
      ? 'won'
      : guesses.length >= JYUTDLE_MAX_GUESSES
        ? 'lost'
        : 'playing';

  const assisted = Boolean(state.assisted || options?.assisted);

  return {
    accepted: true,
    state: assisted
      ? { ...state, guesses, status, assisted: true }
      : { ...state, guesses, status },
    guess: evaluated,
  };
};

const STATUS_PRIORITY: Record<TileStatus, number> = {
  absent: 1,
  present: 2,
  correct: 3,
};

const tonesOf = (group: ToneGroup) =>
  TONES.filter((example) => example.group === group).map(({ tone }) =>
    String(tone),
  );

const TONES_BY_GROUP: Record<ToneGroup, readonly string[]> = {
  yin: tonesOf('yin'),
  yang: tonesOf('yang'),
};

const oppositeToneGroup = (group: ToneGroup): ToneGroup =>
  group === 'yin' ? 'yang' : 'yin';

// Keyboard colors: letter keys upgrade absent → present → correct as guessed.
// Once any guess reveals the target's Yin/Yang register, every tone in the
// eliminated group is marked absent (while remaining clickable).
export const getKeyboardStatuses = (
  guesses: JyutdleGuess[],
): Record<string, TileStatus> => {
  const map: Record<string, TileStatus> = {};
  for (const { tiles } of guesses) {
    for (const { char, status, isTone, toneGroup } of tiles) {
      const prev = map[char];
      if (!prev || STATUS_PRIORITY[status] > STATUS_PRIORITY[prev]) {
        map[char] = status;
      }
      if (isTone) {
        const group = toneGroup ?? getToneGroup(char);
        const eliminated =
          status === 'absent' ? group : oppositeToneGroup(group);
        for (const tone of TONES_BY_GROUP[eliminated]) {
          map[tone] ??= 'absent';
        }
      }
    }
  }
  return map;
};

// Whether a piece of the assist keyboard, such as gw, has a letter that the
// guesses showed is not in the target
export const isPieceRuledOut = (
  piece: string,
  statuses: Record<string, TileStatus>,
) => [...piece].some((letter) => statuses[letter] === 'absent');

export type InputRejection =
  | 'unusedLetter'
  | 'invalidTone'
  | 'invalidKey'
  | 'needLettersFirst'
  | 'needTone'
  | 'pieceTooLong'
  | 'full';

type AppendKeyResult =
  | { ok: true; draft: string }
  | { ok: false; draft: string; reason: InputRejection; key: string };

// Slot-aware input: slots 0..N-2 take Jyutping letters, slot N-1 takes tone 1–6
export const appendKey = (
  draft: string,
  rawKey: string,
  targetLength: number,
): AppendKeyResult => {
  const key = rawKey.toLowerCase();
  if (draft.length >= targetLength) {
    return { ok: false, draft, reason: 'full', key };
  }

  const isLetter = /^[a-z]$/.test(key);
  const isTone = /^[1-6]$/.test(key);
  const isInvalidTone = /^[0789]$/.test(key);
  const onToneSlot = draft.length === targetLength - 1;

  if (isLetter && UNUSED_LETTERS.has(key)) {
    return { ok: false, draft, reason: 'unusedLetter', key };
  }
  if (isInvalidTone) {
    return { ok: false, draft, reason: 'invalidTone', key };
  }
  if (!isLetter && !isTone) {
    return { ok: false, draft, reason: 'invalidKey', key };
  }
  if (onToneSlot) {
    if (isTone) {
      return { ok: true, draft: draft + key };
    }
    return { ok: false, draft, reason: 'needTone', key };
  }
  if (isLetter) {
    return { ok: true, draft: draft + key };
  }
  return { ok: false, draft, reason: 'needLettersFirst', key };
};

// Chunk version of appendKey for multi-letter Jyutping pieces (such as gw, aa,
// ng) and single tones: adds the piece whole or refuses it whole.
export const appendPiece = (
  draft: string,
  rawPiece: string,
  targetLength: number,
): AppendKeyResult => {
  const piece = rawPiece.toLowerCase();
  if (piece.length === 1) {
    return appendKey(draft, piece, targetLength);
  }
  if (draft.length >= targetLength) {
    return { ok: false, draft, reason: 'full', key: piece };
  }
  if (!/^[a-z]+$/.test(piece)) {
    return { ok: false, draft, reason: 'invalidKey', key: piece };
  }
  const unused = [...piece].find((letter) => UNUSED_LETTERS.has(letter));
  if (unused) {
    return { ok: false, draft, reason: 'unusedLetter', key: unused };
  }

  const remainingLetterSlots = targetLength - 1 - draft.length;
  if (remainingLetterSlots === 0) {
    return { ok: false, draft, reason: 'needTone', key: piece };
  }
  if (piece.length > remainingLetterSlots) {
    return { ok: false, draft, reason: 'pieceTooLong', key: piece };
  }
  return { ok: true, draft: draft + piece };
};
