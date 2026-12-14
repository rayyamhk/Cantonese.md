import { describe, expect, it } from 'vitest';
import { acceptedReadings, mergeShownReadings } from './acceptedReadings';

const HEADER = 'char,jyutping,pron_rank,tone_var,literary_vernacular,comment';

// A character list of the given rows, as rime-cantonese writes it
const characterList = (...rows: string[]) => [HEADER, ...rows, ''].join('\n');

describe('acceptedReadings', () => {
  it('should keep the readings marked 預設 or 常用, in the order of the list', () => {
    const list = characterList(
      '行,haang4,常用,,,',
      '行,hang4,常用,,,',
      '你,nei5,預設,,,',
    );

    expect(acceptedReadings(list, [])).toEqual({
      行: ['haang4', 'hang4'],
      你: ['nei5'],
    });
  });

  it('should leave out the readings marked 罕見 or 棄用', () => {
    const list = characterList(
      '日,jat6,預設,,,',
      '日,mik6,罕見,,,',
      '行,hong6,棄用,,,',
    );

    expect(acceptedReadings(list, [])).toEqual({ 日: ['jat6'] });
  });

  it('should keep a changed tone only when it is common', () => {
    const list = characterList(
      '人,jan2,常用,變調,,',
      '人,jan4,預設,本調,,',
      '位,wai2,罕見,變調,,',
      '位,wai6,預設,,,',
    );

    expect(acceptedReadings(list, [])).toEqual({
      人: ['jan2', 'jan4'],
      位: ['wai6'],
    });
  });

  it('should keep a literary or colloquial reading like any other', () => {
    const list = characterList('聽,teng1,常用,,白讀,', '聽,ting3,常用,,,');

    expect(acceptedReadings(list, [])).toEqual({ 聽: ['teng1', 'ting3'] });
  });

  it('should leave out a reading of more than one syllable', () => {
    const list = characterList('卅,saa1 aa6,常用,,,', '卅,saa1,預設,,,');

    expect(acceptedReadings(list, [])).toEqual({ 卅: ['saa1'] });
  });

  it('should add the additions after the readings of the list', () => {
    const list = characterList(
      '拎,ling1,預設,,,',
      '拎,ning1,罕見,,,',
      '聽,ting1,罕見,,文讀,',
    );
    const additions = [
      { character: '拎', reading: 'ning1', example: '拎嘢' },
      { character: '聽', reading: 'ting1', example: '聽日' },
    ];

    expect(acceptedReadings(list, additions)).toEqual({
      拎: ['ling1', 'ning1'],
      聽: ['ting1'],
    });
  });

  it('should refuse an addition that the list does not mark 罕見', () => {
    const list = characterList('拎,ling1,預設,,,', '拎,ning1,棄用,,,');

    expect(() =>
      acceptedReadings(list, [
        { character: '拎', reading: 'ning1', example: '拎嘢' },
      ]),
    ).toThrow('An addition must be a 罕見 reading in the list: 拎 ning1');
    expect(() =>
      acceptedReadings(list, [
        { character: '拎', reading: 'ning4', example: '拎嘢' },
      ]),
    ).toThrow('An addition must be a 罕見 reading in the list: 拎 ning4');
  });

  it('should refuse a list without the expected header', () => {
    expect(() => acceptedReadings('char,jyutping\n你,nei5\n', [])).toThrow(
      `The first line should be "${HEADER}"`,
    );
  });

  it('should refuse a row it cannot read, naming its line', () => {
    const cases: [row: string, message: string][] = [
      ['你,nei5,預設,,', 'Line 2 should have 6 fields: 你,nei5,預設,,'],
      ['你你,nei5,預設,,,', 'Line 2 should start with one character'],
      ['你,nei,預設,,,', 'Line 2 has a reading that is not Jyutping: nei'],
      ['你,nei5,常見,,,', 'Line 2 has an unknown pron_rank: 常見'],
      ['你,nei5,預設,轉調,,', 'Line 2 has an unknown tone_var: 轉調'],
      [
        '你,nei5,預設,,口語,',
        'Line 2 has an unknown literary_vernacular: 口語',
      ],
    ];

    for (const [row, message] of cases) {
      expect(() => acceptedReadings(characterList(row), [])).toThrow(message);
    }
  });

  it('should take an empty line at the end, but not in the middle', () => {
    expect(acceptedReadings(`${HEADER}\n你,nei5,預設,,,\n`, [])).toEqual({
      你: ['nei5'],
    });
    expect(() =>
      acceptedReadings(`${HEADER}\n\n你,nei5,預設,,,\n`, []),
    ).toThrow('Line 2 should have 6 fields');
  });
});

describe('mergeShownReadings', () => {
  it('should add each reading of the table that the list leaves out, and say why it did', () => {
    const list = characterList(
      '啊,aa3,預設,,,',
      '位,wai2,罕見,變調,,',
      '位,wai6,預設,,,',
      '鎳,nip1,預設,,,',
      '鎳,nip6,罕見,,,',
    );
    const table = { aa4: '啊', wai2: '位', nip6: '鎳' };

    expect(mergeShownReadings(list, acceptedReadings(list, []), table)).toEqual(
      {
        readings: {
          啊: ['aa3', 'aa4'],
          位: ['wai6', 'wai2'],
          鎳: ['nip1', 'nip6'],
        },
        merged: [
          { character: '啊', reading: 'aa4', reason: 'not in the list' },
          { character: '位', reading: 'wai2', reason: '罕見、變調' },
          { character: '鎳', reading: 'nip6', reason: '罕見' },
        ],
      },
    );
  });

  it('should add a character that the list gives no accepted reading', () => {
    const list = characterList('你,nei5,預設,,,');

    expect(
      mergeShownReadings(list, acceptedReadings(list, []), { wok3: '喎' })
        .readings,
    ).toEqual({ 你: ['nei5'], 喎: ['wok3'] });
  });

  it('should leave the readings as they are for rare syllables and readings already accepted', () => {
    const list = characterList('你,nei5,預設,,,');
    const readings = acceptedReadings(list, []);

    expect(
      mergeShownReadings(list, readings, { nei5: '你', nei6: null }),
    ).toEqual({ readings, merged: [] });
  });

  it('should refuse a row of the table that is not one character and its syllable', () => {
    const list = characterList('你,nei5,預設,,,');

    expect(() => mergeShownReadings(list, {}, { nei: '你' })).toThrow(
      'The table of syllables has a row that is not one character and its syllable: nei 你',
    );
    expect(() => mergeShownReadings(list, {}, { nei5: '你哋' })).toThrow(
      'The table of syllables has a row that is not one character and its syllable: nei5 你哋',
    );
  });
});
