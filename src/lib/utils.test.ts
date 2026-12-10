// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('should let a later class replace an earlier one of the same kind', () => {
    expect(cn('p-2', false && 'hidden', 'p-4')).toBe('p-4');
  });

  // tailwind-merge stopped doing so in 3.7.1, and Typography relies on it
  it('should let a text size replace an earlier line height', () => {
    expect(cn('leading-none', 'text-base')).toBe('text-base');
  });

  it('should keep a line height that comes after the text size', () => {
    expect(cn('text-base', 'leading-none')).toBe('text-base leading-none');
  });
});
