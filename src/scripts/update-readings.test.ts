// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  outputPath = path.join(createTemporaryDirectory(), 'accepted-readings.json');
});

afterEach(() => {
  vi.restoreAllMocks();
});

const serveList = (list: string, status = 200) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(list, { status }));

describe('main', () => {
  it('should write the readings of the list at the commit, one character to a line', async () => {
    const fetch = serveList(
      createList('你,nei5,預設,,,', '你,lei5,罕見,,,', '行,haang4,預設,,,'),
    );

    expect(
      await main({ args: [COMMIT], outputPath, additions: [], table: {} }),
    ).toBe(0);

    expect(fetch).toHaveBeenCalledWith(LIST_URL);
    expect(fs.readFileSync(outputPath, 'utf8')).toBe(
      '{\n  "你": ["nei5"],\n  "行": ["haang4"]\n}\n',
    );
    expect(console.log).toHaveBeenCalledWith(
      `✅ Wrote the readings of 2 characters to ${outputPath}, from commit ${COMMIT}. Name that commit in README.md.`,
    );
  });

  it("should add the site's own readings", async () => {
    serveList(createList('聽,teng1,預設,,,', '聽,ting1,罕見,,,'));

    await main({
      args: [COMMIT],
      outputPath,
      additions: [{ character: '聽', reading: 'ting1', example: '聽日' }],
      table: {},
    });

    expect(JSON.parse(fs.readFileSync(outputPath, 'utf8'))).toEqual({
      聽: ['teng1', 'ting1'],
    });
  });

  it('should merge the readings of the table of syllables, and list them to review', async () => {
    serveList(createList('位,wai2,罕見,變調,,', '位,wai6,預設,,,'));

    await main({
      args: [COMMIT],
      outputPath,
      additions: [],
      table: { wai2: '位', wai6: '位' },
    });

    expect(JSON.parse(fs.readFileSync(outputPath, 'utf8'))).toEqual({
      位: ['wai6', 'wai2'],
    });
    expect(console.log).toHaveBeenCalledWith(
      'Merged from ladderSyllables.ts, as the list does not accept them. Check each for typos:\n  位 wai2 (罕見、變調)',
    );
  });

  it('should report a row of the table it cannot read, and write nothing', async () => {
    serveList(createList('你,nei5,預設,,,'));

    expect(
      await main({
        args: [COMMIT],
        outputPath,
        additions: [],
        table: { nei: '你' },
      }),
    ).toBe(1);

    expect(fs.existsSync(outputPath)).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      '❌ The table of syllables has a row that is not one character and its syllable: nei 你',
    );
  });

  it.each([[[]], [['main']], [['4cb67a4']]])(
    'should ask for a full commit, and download nothing: %j',
    async (args) => {
      const fetch = serveList(createList());

      expect(await main({ args, outputPath })).toBe(1);

      expect(fetch).not.toHaveBeenCalled();
      expect(fs.existsSync(outputPath)).toBe(false);
      expect(console.error).toHaveBeenCalledWith(
        `❌ Give the full commit of rime-cantonese-upstream to copy from, such as ${COMMIT}`,
      );
    },
  );

  it('should report a list it cannot download, and write nothing', async () => {
    serveList('404: Not Found', 404);

    expect(await main({ args: [COMMIT], outputPath })).toBe(1);

    expect(fs.existsSync(outputPath)).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ Cannot download the character list at ${LIST_URL}: status 404`,
    );
  });

  it('should report a download that fails, and write nothing', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('fetch failed'));

    expect(await main({ args: [COMMIT], outputPath })).toBe(1);

    expect(fs.existsSync(outputPath)).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ Cannot download the character list at ${LIST_URL}: fetch failed`,
    );
  });

  it('should report a list it cannot read, and write nothing', async () => {
    serveList(createList('你,nei,預設,,,'));

    expect(await main({ args: [COMMIT], outputPath })).toBe(1);

    expect(fs.existsSync(outputPath)).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${LIST_URL}\n   Line 2 has a reading that is not Jyutping: nei`,
    );
  });

  it('should write syllables.json one syllable to a line in table order, and write neither file on error', async () => {
    const dir = path.dirname(outputPath);
    const syllablesPath = path.join(dir, 'syllables.json');

    // Error case: neither file is written
    serveList('404: Not Found', 404);
    expect(await main({ args: [COMMIT], outputPath, syllablesPath })).toBe(1);
    expect(fs.existsSync(outputPath)).toBe(false);
    expect(fs.existsSync(syllablesPath)).toBe(false);

    // Success case: writes both files in exact one-entry-per-line layout
    serveList(
      createList('人,jan4,預設,,,', '仁,jan4,常用,,,', '𠱁,aak2,常用,,,'),
    );
    expect(
      await main({
        args: [COMMIT],
        outputPath,
        syllablesPath,
        additions: [],
        table: { aak2: null, jan4: '人' },
      }),
    ).toBe(0);

    expect(fs.readFileSync(syllablesPath, 'utf8')).toBe(
      [
        '{',
        '  "aak2": { "shown": null, "characters": "𠱁" },',
        '  "jan4": { "shown": "人", "characters": "人仁" }',
        '}',
        '',
      ].join('\n'),
    );
  });
});
