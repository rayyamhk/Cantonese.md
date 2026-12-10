// The rules of 粵拼轉換器: what to-jyutping makes of any text, as the two views
// show it. The ruby view shows the text as typed with a reading over each
// Chinese character, and the plain line is the Jyutping alone, to copy.

import type { JyutpingConverter } from '@/lib/jyutpingConverter';

export type CharacterSegment = {
  type: 'character';
  index: number; // Where it is in the text, counting characters, which a choice is made for
  character: string;
  reading: string; // The reader's choice, or else to-jyutping's pick in context
  candidates: string[]; // Every reading to-jyutping knows, in its order
};

export type Segment = CharacterSegment | { type: 'text'; text: string };

// The reading chosen for a character, by its index
export type Choices = ReadonlyMap<number, string>;

export type Conversion = {
  segments: Segment[];
  plainLine: string;
};

const chineseCharacter = /^\p{Script=Han}$/u;

// Punctuation that ends what comes before it, as it's written in ASCII
const closing: Record<string, string> = {
  '，': ',',
  '。': '.',
  '！': '!',
  '？': '?',
  '、': ',',
  '：': ':',
  '；': ';',
  '」': '"',
  '』': '"',
  '）': ')',
  '…': '...',
};

// Punctuation that starts what comes after it
const opening: Record<string, string> = {
  '「': '"',
  '『': '"',
  '（': '(',
};

const asciiClosing = /^[,.!?:;)\]}]+$/;
const asciiOpening = /^[([{]+$/;

type Token =
  | { type: 'word'; text: string }
  | { type: 'opening' | 'closing'; text: string }
  | { type: 'lineBreak' };

const toSegments = (
  text: string,
  converter: JyutpingConverter,
  choices: Choices,
): Segment[] => {
  const readings = converter.getJyutpingList(text);
  const candidates = converter.getJyutpingCandidates(text);
  const segments: Segment[] = [];

  readings.forEach(([character, pick], index) => {
    if (pick && chineseCharacter.test(character)) {
      const known = candidates[index]?.[1] ?? [];
      const all = known.includes(pick) ? known : [pick, ...known];
      const choice = choices.get(index);

      segments.push({
        type: 'character',
        index,
        character,
        reading: choice && all.includes(choice) ? choice : pick,
        candidates: all,
      });
      return;
    }

    const last = segments.at(-1);
    if (last?.type === 'text') {
      last.text += character;
    } else {
      segments.push({ type: 'text', text: character });
    }
  });

  return segments;
};

// Text that isn't a Chinese character with a reading: words, spaces,
// punctuation and line breaks
const tokenizeText = (text: string): Token[] => {
  const tokens: Token[] = [];
  let word = '';

  const endWord = () => {
    if (!word) {
      return;
    }

    // ASCII punctuation on its own, as between Chinese characters
    if (asciiClosing.test(word)) {
      tokens.push({ type: 'closing', text: word });
    } else if (asciiOpening.test(word)) {
      tokens.push({ type: 'opening', text: word });
    } else {
      tokens.push({ type: 'word', text: word });
    }
    word = '';
  };

  for (const character of text) {
    if (character === '\n') {
      endWord();
      tokens.push({ type: 'lineBreak' });
    } else if (/\s/u.test(character)) {
      endWord();
    } else if (closing[character]) {
      endWord();
      tokens.push({ type: 'closing', text: closing[character] });
    } else if (opening[character]) {
      endWord();
      tokens.push({ type: 'opening', text: opening[character] });
    } else if (chineseCharacter.test(character)) {
      // A character with no reading stays as a word of its own
      endWord();
      tokens.push({ type: 'word', text: character });
    } else {
      word += character;
    }
  }

  endWord();
  return tokens;
};

const toPlainLine = (segments: Segment[]) => {
  const tokens = segments.flatMap((segment): Token[] =>
    segment.type === 'character'
      ? [{ type: 'word', text: segment.reading }]
      : tokenizeText(segment.text),
  );

  let line = '';
  let isSpaceDue = false;

  for (const token of tokens) {
    switch (token.type) {
      case 'word':
        line += (isSpaceDue ? ' ' : '') + token.text;
        isSpaceDue = true;
        break;
      case 'opening':
        line += (isSpaceDue ? ' ' : '') + token.text;
        isSpaceDue = false;
        break;
      case 'closing':
        line += token.text;
        isSpaceDue = true;
        break;
      case 'lineBreak':
        line += '\n';
        isSpaceDue = false;
        break;
    }
  }

  return line;
};

export const convert = (
  text: string,
  converter: JyutpingConverter,
  choices: Choices,
): Conversion => {
  const segments = toSegments(text, converter, choices);
  return { segments, plainLine: toPlainLine(segments) };
};
