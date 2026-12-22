// Micro-learning cues shown directly on the Jyutdle board:
// 1. Two-stage live character preview (always prioritizing shown characters,
//    falling back to accepted characters when null)
// 2. True 2-letter Jyutping digraph spans (gw, kw, ng, aa, oe, eo, yu)

import { RULED_OUT_PIECE_WORDS } from '@/features/jyutping/lib/assistKeyboard';
import {
  INITIALS,
  NUCLEI,
  SYLLABIC_NASALS,
  type ToneGroup,
} from '@/features/jyutping/lib/syllableParts';
import type { JyutdleDictionary, JyutdleGuess, TileStatus } from './jyutdle';

type PreviewToneOption = {
  tone: string;
  syllable: string;
  character: string;
};

type LivePreview =
  | { stage: 'none' }
  | { stage: 'tones'; letters: string; options: PreviewToneOption[] }
  | { stage: 'syllable'; syllable: string; character: string };

// The CJK Unified Ideographs block, which holds the more common characters,
// unlike the extension blocks
const isCjkBasic = (character: string) => {
  const code = character.codePointAt(0) ?? 0;
  return code >= 0x4e00 && code <= 0x9fff;
};

// Representative character for a syllable: always prefer the syllable's
// shown character, falling back to its accepted characters (CJK Basic block
// first) when rare or absent.
export const getPreviewCharacter = (
  syllable: string,
  dictionary: JyutdleDictionary,
): string | undefined => {
  const characters = dictionary.getCharacters(syllable);
  return (
    dictionary.getShownCharacter(syllable) ??
    characters.find(isCjkBasic) ??
    characters[0]
  );
};

// Two-stage live preview strictly derived from what the player has typed:
// - Stage 1 (all letter slots filled, before tone): valid tones + characters
// - Stage 2 (full syllable entered): matching character for that syllable
export const getLivePreview = (
  draft: string,
  targetLength: number,
  dictionary: JyutdleDictionary,
): LivePreview => {
  const lower = draft.toLowerCase();
  const letterSlots = targetLength - 1;

  if (lower.length === letterSlots && /^[a-z]+$/.test(lower)) {
    const tones = dictionary.byLetters.get(lower) ?? [];
    const options = tones
      .map((tone) => {
        const syllable = `${lower}${tone}`;
        const character = getPreviewCharacter(syllable, dictionary);
        return character ? { tone, syllable, character } : undefined;
      })
      .filter((option): option is PreviewToneOption => Boolean(option));
    return options.length > 0
      ? { stage: 'tones', letters: lower, options }
      : { stage: 'none' };
  }

  if (lower.length === targetLength && /^[a-z]+[1-6]$/.test(lower)) {
    const character = getPreviewCharacter(lower, dictionary);
    return character
      ? { stage: 'syllable', syllable: lower, character }
      : { stage: 'none' };
  }

  return { stage: 'none' };
};

type DigraphSpan = [start: number, end: number];
export type DigraphPosition = 'start' | 'end';

const isDigraph = (piece: string) => piece.length === 2;

// The two-letter initials, such as gw
const INITIAL_DIGRAPHS: readonly string[] = INITIALS.filter(isDigraph);

// The two-letter nuclei and codas of the finals, such as aa and ng
const FINAL_DIGRAPHS = new Set(
  [
    ...NUCLEI.flatMap(({ nucleus, codas }) => [nucleus, ...codas]),
    ...SYLLABIC_NASALS,
  ].filter(isDigraph),
);

// Finds non-overlapping 2-letter Jyutping digraph spans in a letter string
// (without the tone digit), keeping adjacent digraphs (such as aa + ng in
// gaang) as separate spans.
export const getDigraphSpans = (letters: string): DigraphSpan[] => {
  const lower = letters.toLowerCase();
  const spans: DigraphSpan[] = [];
  let index = 0;

  if (INITIAL_DIGRAPHS.some((digraph) => lower.startsWith(digraph))) {
    spans.push([0, 1]);
    index = 2;
  }

  while (index < lower.length - 1) {
    const pair = lower.slice(index, index + 2);
    if (FINAL_DIGRAPHS.has(pair)) {
      spans.push([index, index + 1]);
      index += 2;
    } else {
      index += 1;
    }
  }

  return spans;
};

// Maps each letter index in a row to whether it starts or ends a digraph
export const getDigraphPositions = (
  letters: string,
): Record<number, DigraphPosition> => {
  const map: Record<number, DigraphPosition> = {};
  for (const [start, end] of getDigraphSpans(letters)) {
    map[start] = 'start';
    map[end] = 'end';
  }
  return map;
};

// What a letter and a tone are called by how they did, on the tiles and the
// keyboards alike
export const letterStatusWords: Record<TileStatus, string> = {
  correct: '啱位',
  present: '喺入面但錯位',
  absent: RULED_OUT_PIECE_WORDS,
};

export const toneStatusWords: Record<TileStatus, string> = {
  correct: '聲調啱',
  present: '同組聲調',
  absent: '唔係呢組聲調',
};

export const describeTileAriaLabel = (
  char: string,
  status: TileStatus,
  isTone: boolean,
  toneGroup?: ToneGroup,
) => {
  if (isTone && toneGroup) {
    const groupName = toneGroup === 'yin' ? '陰調' : '陽調';
    return `第 ${char} 聲（${groupName}），${toneStatusWords[status]}`;
  }
  return `${char}，${letterStatusWords[status]}`;
};

export const describeGuessAnnouncement = ({
  syllable,
  tiles,
}: JyutdleGuess) => {
  const details = tiles
    .map(({ char, status, isTone, toneGroup }) =>
      describeTileAriaLabel(char, status, isTone, toneGroup),
    )
    .join('；');
  return `${syllable}：${details}。`;
};
