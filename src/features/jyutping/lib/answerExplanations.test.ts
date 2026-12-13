import { describe, expect, it } from 'vitest';
import { explainAnswer } from './answerExplanations';

// The lines under an answer to a phrase, typed with the reading given
const explain = (text: string, jyutping: string, typed: string) => {
  const reading = jyutping.split(' ');
  const typedSyllables = typed.split(' ');
  return explainAnswer(
    { text, jyutping, source: { fileName: text } },
    reading.map((expected, index) => ({
      typed: typedSyllables[index] ?? '',
      expected,
      isRight: typedSyllables[index] === expected,
    })),
  );
};

describe('explainAnswer', () => {
  it('should say nothing of a right answer', () => {
    expect(explain('有人', 'jau5 jan4', 'jau5 jan4')).toEqual([]);
  });

  it('should explain a mistake, after its character', () => {
    expect(explain('有人', 'jau5 jan4', 'yau5 jan4')).toEqual([
      '有：英文 y 嗰個音，粵拼寫 j。',
    ]);
  });

  it('should say nothing of a syllable that no rule explains', () => {
    expect(explain('有人', 'jau5 jan4', 'jau5 gwok4')).toEqual([]);
  });

  it('should explain one mistake in the letters, then one in a tone', () => {
    // The tone comes first in the phrase, and 花 has a second in its letters
    expect(explain('史有花', 'si2 jau5 faa1', 'si5 yau5 fa1')).toEqual([
      '有：英文 y 嗰個音，粵拼寫 j。',
      '史：2 升到高（史），5 升到中（市）。',
    ]);
  });

  it('should explain both mistakes of one syllable', () => {
    expect(explain('有人', 'jau5 jan4', 'yau2 jan4')).toEqual([
      '有：英文 y 嗰個音，粵拼寫 j。',
      '有：2 升到高（史），5 升到中（市）。',
    ]);
  });

  it('should explain the first two in the letters when the tones are right', () => {
    expect(explain('花有張', 'faa1 jau5 zoeng1', 'fa1 yau5 joeng1')).toEqual([
      '花：後面冇韻尾，一定寫 aa。',
      '有：英文 y 嗰個音，粵拼寫 j。',
    ]);
  });

  it('should explain the first two in the tones when the letters are right', () => {
    expect(explain('史試時', 'si2 si3 si4', 'si5 si6 si6')).toEqual([
      '史：2 升到高（史），5 升到中（市）。',
      '試：3 係中（試），6 係低（事）。',
    ]);
  });

  it('should give one explanation once, after both its characters', () => {
    expect(explain('有花人', 'jau5 faa1 jan4', 'yau5 fa1 yan4')).toEqual([
      '有、人：英文 y 嗰個音，粵拼寫 j。',
      '花：後面冇韻尾，一定寫 aa。',
    ]);
  });

  it('should name the first two of more characters', () => {
    expect(
      explain('有人又有', 'jau5 jan4 jau6 jau5', 'yau5 yan4 yau6 yau5'),
    ).toEqual(['有、人等：英文 y 嗰個音，粵拼寫 j。']);
  });

  it('should name a character once, however often it comes', () => {
    expect(explain('人有人', 'jan4 jau5 jan4', 'yan4 jau5 yan4')).toEqual([
      '人：英文 y 嗰個音，粵拼寫 j。',
    ]);
  });

  it('should explain only what was typed', () => {
    expect(explain('有人', 'jau5 jan4', 'yau5')).toEqual([
      '有：英文 y 嗰個音，粵拼寫 j。',
    ]);
    expect(explain('有人', 'jau5 jan4', '')).toEqual([]);
    // Shown before its tone was typed
    expect(explain('有人', 'jau5 jan4', 'yau')).toEqual([
      '有：英文 y 嗰個音，粵拼寫 j。',
    ]);
  });
});
