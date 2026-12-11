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

  // The theme's line height for text with ruby readings
  it('should let leading-ruby replace an earlier line height', () => {
    expect(cn('leading-normal', 'leading-ruby')).toBe('leading-ruby');
  });

  // As the text size's modifier, so that no text size can drop it
  it('should keep ruby as the line height of a text size', () => {
    expect(cn('text-sm leading-normal', 'text-2xl/ruby')).toBe('text-2xl/ruby');
  });
});
