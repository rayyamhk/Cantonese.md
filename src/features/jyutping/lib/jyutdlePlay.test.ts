import { describe, expect, it } from 'vitest';
import { buildJyutdleDictionary, createJyutdle } from './jyutdle';
import {
  getJyutdleStarter,
  type JyutdleAction,
  type JyutdleMove,
  type JyutdlePlay,
  playJyutdle,
  startJyutdlePlay,
} from './jyutdlePlay';

const dictionary = buildJyutdleDictionary({
  caan1: { shown: '餐', characters: '餐' },
  saan1: { shown: '山', characters: '山' },
  saan2: { shown: '散', characters: '散' },
  caan4: { shown: '殘', characters: '殘' },
  caan2: { shown: '產', characters: '產' },
  caan6: { shown: '棧', characters: '棧' },
  baan1: { shown: '班', characters: '班' },
  daai6: { shown: '大', characters: '大' },
  gaai1: { shown: '街', characters: '街' },
});

const start = () =>
  startJyutdlePlay(createJyutdle({ character: '餐', syllable: 'caan1' }));

// Each letter or tone of a text as its own key
const keys = (text: string): JyutdleAction[] =>
  [...text].map((key) => ({ type: 'key', key }));

const submit: JyutdleAction = { type: 'submit', assisted: false };

// Plays every action in turn, and returns the last move
const playAll = (
  actions: JyutdleAction[],
  play: JyutdlePlay = start(),
): JyutdleMove =>
  actions.reduce<JyutdleMove>(
    (move, action) => playJyutdle(move.play, action, dictionary),
    { play },
  );

describe('playJyutdle', () => {
  it.each<[string, JyutdleAction[], string]>([
    ['an unused letter', keys('x'), '粵拼冇 x，寫 s。'],
    ['tone 8', keys('8'), '粵拼只有 1–6 聲，第 8 聲（中入）寫做 3。'],
    ['tone 9', keys('9'), '粵拼只有 1–6 聲，第 9 聲（陽入）寫做 6。'],
    ['tone 0', keys('0'), '粵拼只有 1–6 聲，冇第 0 聲。'],
    [
      'a key that is not Jyutping',
      keys('-'),
      '只可以打英文字母（a–z）同聲調（1–6）。',
    ],
    [
      'a piece too long for the letters left',
      [...keys('saa'), { type: 'piece', piece: 'ng' }],
      '得返 1 格，放唔落 ng。',
    ],
    [
      'a guess without a tone',
      [...keys('caan'), submit],
      '記得最後加聲調（1–6）。',
    ],
    [
      'a tone the letters never take',
      [...keys('caan5'), submit],
      '「caan」冇第 5 聲，試下其他聲調。',
    ],
    [
      'a guess already made',
      [...keys('caan4'), submit, ...keys('caan4'), submit],
      '你已經估過呢個音喇。',
    ],
    [
      'a key from a Chinese input method',
      [{ type: 'ime' }],
      '請先切換做英文輸入法。',
    ],
  ])(
    'should refuse %s, show and say why, and shake the board',
    (_, actions, why) => {
      const before = playAll(actions.slice(0, -1)).play;
      const move = playJyutdle(before, actions.at(-1)!, dictionary);

      expect(move).toEqual({
        play: { ...before, message: why, shakeCount: before.shakeCount + 1 },
        announcement: why,
      });
    },
  );

  it('should add a key or a piece to the draft and say nothing, so the same refusal twice is heard twice', () => {
    const refused = playAll([...keys('caan5'), submit]);
    expect(refused.announcement).toBe('「caan」冇第 5 聲，試下其他聲調。');

    const backspace = playJyutdle(
      refused.play,
      { type: 'backspace' },
      dictionary,
    );
    expect(backspace).toEqual({
      play: { ...refused.play, draft: 'caan', message: '' },
      announcement: '',
    });

    const again = playAll([...keys('5'), submit], backspace.play);
    expect(again.announcement).toBe('「caan」冇第 5 聲，試下其他聲調。');
    expect(again.play.shakeCount).toBe(2);

    const piece = playAll(
      [
        { type: 'backspace', count: 5 },
        { type: 'key', key: 'S' },
        { type: 'piece', piece: 'aa' },
      ],
      again.play,
    );
    expect(piece).toEqual({
      play: { ...again.play, draft: 'saa', message: '' },
      announcement: '',
    });
  });

  it('should do nothing on backspace with an empty draft', () => {
    const play = start();
    expect(playJyutdle(play, { type: 'backspace' }, dictionary)).toEqual({
      play,
    });
  });

  it('should save a guess, clear the draft and say how each letter and tone did', () => {
    const move = playAll([...keys('saan2'), submit]);

    expect(move.play.draft).toBe('');
    expect(move.play.state.guesses.map(({ syllable }) => syllable)).toEqual([
      'saan2',
    ]);
    expect(move.announcement).toBe(
      'saan2：s，唔喺入面；a，啱位；a，啱位；n，啱位；第 2 聲（陰調），同組聲調。',
    );
    expect(move.save).toBe(true);
    expect(move.focus).toBeUndefined();
  });

  it('should announce a win, move focus to the end and save it', () => {
    const move = playAll([...keys('caan4'), submit, ...keys('caan1'), submit]);

    expect(move.play.state.status).toBe('won');
    expect(move.announcement).toBe('估中咗！答案係餐 caan1，用咗 2 次。');
    expect(move.focus).toBe('end');
    expect(move.save).toBe(true);
  });

  it('should announce a loss after six wrong guesses, move focus to the end and save it', () => {
    const wrong = ['caan2', 'caan4', 'caan6', 'saan1', 'saan2', 'baan1'];
    const move = playAll(wrong.flatMap((guess) => [...keys(guess), submit]));

    expect(move.play.state.status).toBe('lost');
    expect(move.announcement).toBe('今次估唔中。答案係餐 caan1。');
    expect(move.focus).toBe('end');
    expect(move.save).toBe(true);
  });

  it('should ignore every action once the game is over', () => {
    const { play } = playAll([...keys('caan1'), submit]);

    for (const action of [
      ...keys('s'),
      { type: 'piece', piece: 'aa' },
      { type: 'backspace' },
      submit,
      { type: 'starter' },
      { type: 'ime' },
    ] satisfies JyutdleAction[]) {
      expect(playJyutdle(play, action, dictionary)).toEqual({ play });
    }
  });

  it('should fill the starter word only before the first guess, never with the target', () => {
    const move = playJyutdle(start(), { type: 'starter' }, dictionary);
    expect(move).toEqual({
      play: { ...start(), draft: 'saan1' },
      announcement: '已填入起手字：山 saan1，按提交就可以試估。',
    });
    expect(getJyutdleStarter(start(), dictionary)).toEqual({
      character: '山',
      syllable: 'saan1',
    });

    const guessed = playAll([submit], move.play).play;
    expect(getJyutdleStarter(guessed, dictionary)).toBeUndefined();
    expect(playJyutdle(guessed, { type: 'starter' }, dictionary)).toEqual({
      play: guessed,
    });
  });

  it('should mark the game assisted once any guess is made with 輔助鍵盤 on, and keep the mark after', () => {
    const plain = playAll([...keys('saan1'), submit]);
    expect(plain.play.state.assisted).toBeUndefined();

    const assisted = playAll(
      [...keys('saan2'), { type: 'submit', assisted: true }],
      plain.play,
    );
    expect(assisted.play.state.assisted).toBe(true);

    const after = playAll([...keys('caan1'), submit], assisted.play);
    expect(after.play.state.assisted).toBe(true);
  });

  it('should not save a refused guess', () => {
    expect(playAll([...keys('caan'), submit]).save).toBeUndefined();
  });
});
