// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { toTemplate } from './idiomTemplate';

vi.mock('node:crypto', () => ({
  default: {
    randomInt: vi.fn().mockImplementation(() => 0),
  },
}));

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
