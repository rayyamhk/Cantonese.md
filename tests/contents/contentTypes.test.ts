// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// There is code for idioms only. A new content type needs its own code, not
// only a folder of entries.
describe('src/contents', () => {
  it('should hold only the idioms', () => {
    const folders = fs
      .readdirSync(path.join(process.cwd(), 'src', 'contents'), {
        withFileTypes: true,
      })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    expect(
      folders,
      'Each content type has code of its own: see docs/adr/0002-organize-by-feature-without-a-content-type-registry.md',
    ).toEqual(['idioms']);
  });
});
