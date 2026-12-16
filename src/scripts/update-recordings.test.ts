// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTemporaryDirectory } from '@/testing/mocks/idiomEntries';
import { listRecordings, main } from './update-recordings';

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('listRecordings', () => {
  it('should group the tones of each spelling, sorted, and skip hidden files', () => {
    expect(
      listRecordings(['hong4.mp3', 'aa3.mp3', '.DS_Store', 'aa1.mp3']),
    ).toEqual({ recordings: { aa: '13', hong: '4' }, unexpected: [] });
  });

  it('should name each file that is not the clip of one syllable', () => {
    expect(
      listRecordings(['aa7.mp3', 'Aa1.mp3', 'aa1.wav', 'aa1.mp3']).unexpected,
    ).toEqual(['aa7.mp3', 'Aa1.mp3', 'aa1.wav']);
  });
});

describe('main', () => {
  const setUp = (fileNames: string[]) => {
    const clipDirectory = createTemporaryDirectory();
    for (const fileName of fileNames) {
      fs.writeFileSync(path.join(clipDirectory, fileName), '');
    }
    const outputPath = path.join(
      createTemporaryDirectory(),
      'recordedSyllables.json',
    );
    return { clipDirectory, outputPath };
  };

  it('should write the recordings, one spelling to a line', () => {
    const options = setUp(['si1.mp3', 'si6.mp3', 'aa3.mp3']);

    expect(main(options)).toBe(0);
    expect(fs.readFileSync(options.outputPath, 'utf8')).toBe(
      '{\n  "aa": "3",\n  "si": "16"\n}\n',
    );
  });

  it('should write nothing when a file is not a clip', () => {
    const options = setUp(['aa3.mp3', 'notes.txt']);

    expect(main(options)).toBe(1);
    expect(fs.existsSync(options.outputPath)).toBe(false);
  });

  it('should write nothing without the clips', () => {
    const outputPath = path.join(createTemporaryDirectory(), 'out.json');

    expect(main({ clipDirectory: '/no/such/folder', outputPath })).toBe(1);
    expect(fs.existsSync(outputPath)).toBe(false);
  });
});
