// @vitest-environment node

import fs from 'node:fs';
import { beforeEach, afterEach, expect, it, vi, describe } from 'vitest';
import { idiomTemplate } from '@/features/idioms/lib/idiomTemplate';
import { main, toTemplate } from './generate-content';

vi.mock('node:fs', () => ({
  default: {
    existsSync: vi.fn().mockImplementation(() => false),
    mkdirSync: vi.fn().mockImplementation(() => undefined),
    writeFileSync: vi.fn().mockImplementation(() => undefined),
  },
}));

vi.mock('node:crypto', () => ({
  default: {
    randomInt: vi.fn().mockImplementation(() => 0),
  },
}));

const existsSyncMock = vi.mocked(fs.existsSync);
const writeFileSyncMock = vi.mocked(fs.writeFileSync);

describe('main', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(process, 'cwd').mockReturnValue('/mock-cwd');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return 1 when the term is missing', () => {
    const exitCode = main(undefined);
    expect(exitCode).toBe(1);
    expect(console.error).toHaveBeenCalledWith(
      'Error: You must provide the term of the idiom.',
    );
    expect(console.error).toHaveBeenCalledWith(
      'Example: pnpm run gen:content 賣魚佬沖涼, which will generate a new file at src/contents/idioms/賣魚佬沖涼.md.',
    );
  });

  // As it once took the content type first: `gen:content idioms 賣魚佬沖涼`
  it('should return 1 and write nothing when given more than the term', () => {
    const exitCode = main('idioms', '賣魚佬沖涼');
    expect(exitCode).toBe(1);
    expect(writeFileSyncMock).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      'Error: Give only the term of the idiom, not "idioms 賣魚佬沖涼".',
    );
  });

  it('should return 1 when file already exists', () => {
    existsSyncMock.mockReturnValueOnce(true);
    const exitCode = main('testFileName');
    expect(exitCode).toBe(1);
    expect(console.error).toHaveBeenCalledWith(
      'Error: File "testFileName.md" already exists at src/contents/idioms/testFileName.md.',
    );
  });

  it('should return 0 when the term is provided', () => {
    const exitCode = main('testFileName');
    expect(exitCode).toBe(0);
    expect(writeFileSyncMock).toHaveBeenCalledWith(
      '/mock-cwd/src/contents/idioms/testFileName.md',
      toTemplate(idiomTemplate),
      'utf8',
    );
    expect(console.log).toHaveBeenCalledWith(
      'New idiom generated at src/contents/idioms/testFileName.md.',
    );
  });
});

describe('toTemplate', () => {
  it('should generate a template from template object', () => {
    const template = toTemplate({
      id: '',
      a: 'test1',
      b: '',
      ccccc: 'test3',
      d: '',
    });
    const expectedTemplate = `---
id: aaaaaaaaaaaa
a: test1
b:
ccccc: test3
d:
---

`;
    expect(template).toBe(expectedTemplate);
  });

  it('should override the template id', () => {
    const template = toTemplate({
      id: 'testId',
      a: 'test1',
      b: '',
      ccccc: 'test3',
      d: '',
    });
    const expectedTemplate = `---
id: aaaaaaaaaaaa
a: test1
b:
ccccc: test3
d:
---

`;
    expect(template).toBe(expectedTemplate);
  });

  it('should leave the template object as it was', () => {
    const templateObject = { id: '', a: 'test1' };

    toTemplate(templateObject);

    expect(templateObject).toEqual({ id: '', a: 'test1' });
  });
});
