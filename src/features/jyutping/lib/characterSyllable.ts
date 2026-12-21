// A character with one of its syllables, such as 餐 caan1, and how it is
// written where it is kept: in both daily schedules, and in the games saved in
// a reader's browser

export type CharacterSyllable = { character: string; syllable: string };

export const formatCharacterSyllable = ({
  character,
  syllable,
}: CharacterSyllable) => `${character} ${syllable}`;

// Takes a text of that form, which isCharacterSyllable tells
export const parseCharacterSyllable = (text: string): CharacterSyllable => {
  const [character = '', syllable = ''] = text.split(' ');
  return { character, syllable };
};

export const isCharacterSyllable = (text: string) =>
  /^\S+ [a-z]+[1-6]$/.test(text);
