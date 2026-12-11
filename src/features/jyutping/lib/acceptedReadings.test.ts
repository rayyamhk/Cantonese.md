// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { acceptedReadings, readingAdditions } from './acceptedReadings';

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

  it('should leave out a changed tone, even when it is common', () => {
    const list = characterList('人,jan2,常用,變調,,', '人,jan4,預設,本調,,');

    expect(acceptedReadings(list, [])).toEqual({ 人: ['jan4'] });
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

describe('the copied list of rime-cantonese', () => {
  const list = fs.readFileSync(
    path.join(process.cwd(), 'vendor/rime-cantonese/char.csv'),
    'utf8',
  );
  const readings = acceptedReadings(list, readingAdditions);

  it('should give each addition as a reading', () => {
    for (const { character, reading } of readingAdditions) {
      expect(readings[character]).toContain(reading);
    }
  });

  it('should leave out 懶音, changed tones and rare readings', () => {
    expect(readings).toMatchObject({
      你: ['nei5'],
      我: ['ngo5'],
      愛: ['oi3'],
      日: ['jat6'],
      行: ['haang4', 'hang4', 'hang6', 'hong4'],
    });
  });

  it('should give 聽 its reading in 聽日', () => {
    expect(readings['聽']).toEqual(['teng1', 'ting3', 'ting1']);
  });
});
