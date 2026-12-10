// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { toTemplate } from './idiomTemplate';

vi.mock('node:crypto', () => ({
  default: {
    randomInt: vi.fn().mockImplementation(() => 0),
  },
}));

describe('toTemplate', () => {
  // Whether the real template makes a draft with a valid id is tested in entries.test.ts
  it('should write each field, with a new id in place of any given', () => {
    const template = toTemplate({
      id: 'testId',
      a: 'test1',
      b: '',
    });

    expect(template).toBe(`---
id: aaaaaaaaaaaa
a: test1
b:
---

`);
  });

  it('should leave the template object as it was', () => {
    const templateObject = { id: '', a: 'test1' };

    toTemplate(templateObject);

    expect(templateObject).toEqual({ id: '', a: 'test1' });
  });
});
