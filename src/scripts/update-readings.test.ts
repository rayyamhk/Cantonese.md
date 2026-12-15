// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';
import { createTemporaryDirectory } from '@/testing/mocks/idiomEntries';
import { main } from './update-readings';

const COMMIT = '4cb67a486312e5f0f13cc842433617104d75de87';
const LIST_URL = `https://raw.githubusercontent.com/CanCLID/rime-cantonese-upstream/${COMMIT}/char.csv`;

// A character list of the given rows, as rime-cantonese writes it
const createList = (...rows: string[]) =>
  [
    'char,jyutping,pron_rank,tone_var,literary_vernacular,comment',
    ...rows,
    '',
  ].join('\n');

let outputPath: string;

const writeDictionary = (dictionary: unknown) => {
  fs.writeFileSync(outputPath, JSON.stringify(dictionary), 'utf8');
};

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  outputPath = path.join(createTemporaryDirectory(), 'syllables.json');
  writeDictionary({});
});

afterEach(() => {
  vi.restoreAllMocks();
});

const serveList = (list: string, status = 200) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(list, { status }));

describe('main', () => {
  it('should write the syllable dictionary at the commit, one syllable to a line, keeping shown characters', async () => {
    writeDictionary({
      haang4: { shown: '行', characters: '' },
      nei5: { shown: '你', characters: '' },
    });
    const fetch = serveList(
      createList('你,nei5,預設,,,', '你,lei5,罕見,,,', '行,haang4,預設,,,'),
    );

    expect(await main({ args: [COMMIT], outputPath, additions: [] })).toBe(0);

    expect(fetch).toHaveBeenCalledWith(LIST_URL);
    expect(fs.readFileSync(outputPath, 'utf8')).toBe(
      [
        '{',
        '  "haang4": { "shown": "行", "characters": "行" },',
        '  "nei5": { "shown": "你", "characters": "你" }',
        '}',
        '',
      ].join('\n'),
    );
    expect(console.log).toHaveBeenCalledWith(
      `✅ Wrote 2 syllables (2 characters) to ${outputPath}, from commit ${COMMIT}. Name that commit in README.md.`,
    );
  });

  it("should add the site's own readings, and warn on ones not marked 罕見", async () => {
    writeDictionary({
      teng1: { shown: '聽', characters: '' },
      ting1: { shown: null, characters: '' },
    });
    serveList(
      createList('聽,teng1,預設,,,', '聽,ting1,罕見,,,', '婆,po4,預設,,,'),
    );

    expect(
      await main({
        args: [COMMIT],
        outputPath,
        additions: [
          { character: '聽', reading: 'ting1' },
          { character: '婆', reading: 'po2' },
        ],
      }),
    ).toBe(0);

    expect(
      JSON.parse(fs.readFileSync(outputPath, 'utf8')) as SyllableDictionary,
    ).toEqual({
      po2: { shown: null, characters: '婆' },
      po4: { shown: null, characters: '婆' },
      teng1: { shown: '聽', characters: '聽' },
      ting1: { shown: null, characters: '聽' },
    });
    expect(console.log).toHaveBeenCalledWith(
      '⚠️ Additions not marked 罕見 in the list. Check each for typos:\n  婆 po2 (not in the list)',
    );
  });

  it('should keep a shown character, add its reading if unaccepted, list it for review, and drop it when removed', async () => {
    writeDictionary({
      wai2: { shown: '位', characters: '' },
      wai6: { shown: '位', characters: '' },
    });
    const list = createList('位,wai2,罕見,變調,,', '位,wai6,預設,,,');
    serveList(list);

    expect(await main({ args: [COMMIT], outputPath, additions: [] })).toBe(0);

    expect(
      JSON.parse(fs.readFileSync(outputPath, 'utf8')) as SyllableDictionary,
    ).toEqual({
      wai2: { shown: '位', characters: '位' },
      wai6: { shown: '位', characters: '位' },
    });
    expect(console.log).toHaveBeenCalledWith(
      'Merged from shown characters in syllables.json, as the list does not accept them. Check each for typos:\n  位 wai2 (罕見、變調)',
    );

    // Taking that shown character back out and rerunning removes the reading
    writeDictionary({
      wai2: { shown: null, characters: '位' },
      wai6: { shown: '位', characters: '位' },
    });
    serveList(list);
    expect(await main({ args: [COMMIT], outputPath, additions: [] })).toBe(0);

    expect(
      JSON.parse(fs.readFileSync(outputPath, 'utf8')) as SyllableDictionary,
    ).toEqual({
      wai6: { shown: '位', characters: '位' },
    });
  });

  it('should start new syllables with shown as null and drop rare syllables no character reads', async () => {
    writeDictionary({
      aak2: { shown: null, characters: '鈪' },
      jan4: { shown: '人', characters: '人' },
    });
    serveList(
      createList('人,jan4,預設,,,', '仁,jan4,常用,,,', '𠱁,bo3,常用,,,'),
    );

    expect(await main({ args: [COMMIT], outputPath, additions: [] })).toBe(0);

    expect(fs.readFileSync(outputPath, 'utf8')).toBe(
      [
        '{',
        '  "bo3": { "shown": null, "characters": "𠱁" },',
        '  "jan4": { "shown": "人", "characters": "人仁" }',
        '}',
        '',
      ].join('\n'),
    );
  });

  it('should name each addition and shown character that it leaves out, and no reading the list gives', async () => {
    writeDictionary({ ga3: { shown: '㗎', characters: '㗎' } });
    serveList(
      createList('㗎,ga3,預設,,,', '㗎,gaa3,常用,,,', '嘎,ga4,常用,,,'),
    );

    expect(
      await main({
        args: [COMMIT],
        outputPath,
        additions: [{ character: '嚹', reading: 'la4' }],
      }),
    ).toBe(0);

    expect(console.log).toHaveBeenCalledWith(
      '⚠️ Left out, as excludedSyllables names their syllables. Check each is meant to go:\n  嚹 la4 (an addition)\n  㗎 ga3 (a shown character)',
    );
    expect(console.log).not.toHaveBeenCalledWith(
      expect.stringContaining('Additions not marked 罕見'),
    );
  });

  it('should leave out excluded syllables from the list, additions, and shown characters while keeping other readings', async () => {
    writeDictionary({
      ga3: { shown: '㗎', characters: '㗎' },
      gaa3: { shown: '嫁', characters: '㗎嫁' },
      la3: { shown: '嘞', characters: '嘞' },
    });
    serveList(
      createList(
        '㗎,ga3,預設,,,',
        '㗎,gaa3,常用,,,',
        '嫁,gaa3,預設,,,',
        '嘎,ga4,常用,,,',
        '嘎,gaa4,預設,,,',
        '嘞,laak3,預設,,,',
        '嚹,laa4,預設,,,',
      ),
    );

    expect(
      await main({
        args: [COMMIT],
        outputPath,
        additions: [{ character: '嚹', reading: 'la4' }],
      }),
    ).toBe(0);

    expect(
      JSON.parse(fs.readFileSync(outputPath, 'utf8')) as SyllableDictionary,
    ).toEqual({
      gaa3: { shown: '嫁', characters: '㗎嫁' },
      gaa4: { shown: null, characters: '嘎' },
      laa4: { shown: null, characters: '嚹' },
      laak3: { shown: null, characters: '嘞' },
    });
    expect(console.log).not.toHaveBeenCalledWith(
      expect.stringContaining('Merged from shown characters'),
    );
  });

  it('should report a missing dictionary and write nothing', async () => {
    fs.unlinkSync(outputPath);
    const fetch = serveList(createList('你,nei5,預設,,,'));

    expect(await main({ args: [COMMIT], outputPath, additions: [] })).toBe(1);

    expect(fetch).not.toHaveBeenCalled();
    expect(fs.existsSync(outputPath)).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ The syllable dictionary is missing: ${outputPath}`,
    );
  });

  it('should report an unreadable dictionary and leave it untouched', async () => {
    fs.writeFileSync(outputPath, '{not json', 'utf8');
    const fetch = serveList(createList('你,nei5,預設,,,'));

    expect(await main({ args: [COMMIT], outputPath, additions: [] })).toBe(1);

    expect(fetch).not.toHaveBeenCalled();
    expect(fs.readFileSync(outputPath, 'utf8')).toBe('{not json');
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining(
        `❌ Cannot read the syllable dictionary at ${outputPath}:`,
      ),
    );
  });

  it.each([
    [
      'a key that is not a syllable',
      { nei: { shown: '你', characters: '你' } },
      'not a syllable: nei',
    ],
    [
      'shown with two characters',
      { nei5: { shown: '你哋', characters: '你' } },
      'invalid shown character for nei5',
    ],
    [
      'shown as an empty string',
      { nei5: { shown: '', characters: '你' } },
      'invalid shown character for nei5',
    ],
    [
      'shown missing',
      { nei5: { characters: '你' } },
      'invalid shown character for nei5',
    ],
    [
      'shown as a number',
      { nei5: { shown: 1, characters: '你' } },
      'invalid shown character for nei5',
    ],
  ])(
    'should report %s in the dictionary and write nothing',
    async (_, badDictionary, message) => {
      writeDictionary(badDictionary);
      const before = fs.readFileSync(outputPath, 'utf8');
      serveList(createList('你,nei5,預設,,,'));

      expect(await main({ args: [COMMIT], outputPath, additions: [] })).toBe(1);

      expect(fs.readFileSync(outputPath, 'utf8')).toBe(before);
      expect(console.error).toHaveBeenCalledWith(
        expect.stringContaining(message),
      );
    },
  );

  it.each([[[]], [['main']], [['4cb67a4']]])(
    'should ask for a full commit, and download nothing: %j',
    async (args) => {
      const before = fs.readFileSync(outputPath, 'utf8');
      const fetch = serveList(createList());

      expect(await main({ args, outputPath })).toBe(1);

      expect(fetch).not.toHaveBeenCalled();
      expect(fs.readFileSync(outputPath, 'utf8')).toBe(before);
      expect(console.error).toHaveBeenCalledWith(
        `❌ Give the full commit of rime-cantonese-upstream to copy from, such as ${COMMIT}`,
      );
    },
  );

  it('should report a list it cannot download, and leave the dictionary untouched', async () => {
    const before = fs.readFileSync(outputPath, 'utf8');
    serveList('404: Not Found', 404);

    expect(await main({ args: [COMMIT], outputPath })).toBe(1);

    expect(fs.readFileSync(outputPath, 'utf8')).toBe(before);
    expect(console.error).toHaveBeenCalledWith(
      `❌ Cannot download the character list at ${LIST_URL}: status 404`,
    );
  });

  it('should report a download that fails, and leave the dictionary untouched', async () => {
    const before = fs.readFileSync(outputPath, 'utf8');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('fetch failed'));

    expect(await main({ args: [COMMIT], outputPath })).toBe(1);

    expect(fs.readFileSync(outputPath, 'utf8')).toBe(before);
    expect(console.error).toHaveBeenCalledWith(
      `❌ Cannot download the character list at ${LIST_URL}: fetch failed`,
    );
  });

  it('should report a list it cannot read, and leave the dictionary untouched', async () => {
    const before = fs.readFileSync(outputPath, 'utf8');
    serveList(createList('你,nei,預設,,,'));

    expect(await main({ args: [COMMIT], outputPath })).toBe(1);

    expect(fs.readFileSync(outputPath, 'utf8')).toBe(before);
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${LIST_URL}\n   Line 2 has a reading that is not Jyutping: nei`,
    );
  });
});
