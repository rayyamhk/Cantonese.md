// @vitest-environment node

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { serverOnlyModules } from '../../../../eslint/serverOnly.mjs';

describe('serverOnlyModules', () => {
  it('should list exactly the modules marked "// Server only"', () => {
    const marked = fs
      .globSync('src/**/*.{ts,tsx}')
      .filter((file) =>
        fs.readFileSync(file, 'utf8').startsWith('// Server only'),
      )
      .map((file) => file.replace(/^src\//, '@/').replace(/\.tsx?$/, ''));

    expect(marked.toSorted()).toEqual(serverOnlyModules.toSorted());
  });
});
