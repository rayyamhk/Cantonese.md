// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idiomTemplate, toTemplate } from '@/features/idioms/lib/idiomTemplate';
import { createTemporaryDirectory } from '@/testing/mocks/idiomEntries';
import { main } from './generate-content';

// The same id every time, so that a file can be compared with the template
vi.mock('node:crypto', () => ({
  default: {
    randomInt: vi.fn().mockImplementation(() => 0),
  },
}));

let directory: string;

const filePath = (term: string) =>
  path.join(directory, 'src', 'contents', 'idioms', `${term}.md`);

// Files are written to a temporary project, which has no idioms yet
beforeEach(() => {
  directory = createTemporaryDirectory();
  vi.spyOn(process, 'cwd').mockReturnValue(directory);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('main', () => {
  it('should write a new idiom from the template', () => {
    expect(main('賣魚佬沖涼')).toBe(0);

    expect(fs.readFileSync(filePath('賣魚佬沖涼'), 'utf8')).toBe(
      toTemplate(idiomTemplate),
    );
    expect(console.log).toHaveBeenCalledWith(
      'New idiom generated at src/contents/idioms/賣魚佬沖涼.md.',
    );
  });

  it('should fail and explain when the term is missing', () => {
    expect(main(undefined)).toBe(1);

    expect(console.error).toHaveBeenCalledWith(
      'Example: pnpm run gen:content 賣魚佬沖涼, which will generate a new file at src/contents/idioms/賣魚佬沖涼.md.',
    );
  });

  // As it once took the content type first: `gen:content idioms 賣魚佬沖涼`
  it('should fail and write nothing when given more than the term', () => {
    expect(main('idioms', '賣魚佬沖涼')).toBe(1);

    expect(fs.existsSync(filePath('賣魚佬沖涼'))).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      'Error: Give only the term of the idiom, not "idioms 賣魚佬沖涼".',
    );
  });

  it('should fail and keep the file when the idiom already exists', () => {
    fs.mkdirSync(path.dirname(filePath('賣魚佬沖涼')), { recursive: true });
    fs.writeFileSync(filePath('賣魚佬沖涼'), '內容');

    expect(main('賣魚佬沖涼')).toBe(1);

    expect(fs.readFileSync(filePath('賣魚佬沖涼'), 'utf8')).toBe('內容');
    expect(console.error).toHaveBeenCalledWith(
      'Error: File "賣魚佬沖涼.md" already exists at src/contents/idioms/賣魚佬沖涼.md.',
    );
  });
});
