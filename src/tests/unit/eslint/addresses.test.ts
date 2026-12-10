// @vitest-environment node

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

// Whether the project's lint rules say to take the address from @/shared/lib/addresses
const isRejected = async (code: string) => {
  const [result] = await eslint.lintText(code, {
    filePath: 'src/components/Probe.tsx',
  });
  return (result?.messages ?? []).some(({ message }) =>
    message.includes('@/shared/lib/addresses'),
  );
};

describe('the lint rule on addresses', () => {
  it.each([
    'export const A = () => <a href="/idioms">x</a>;',
    'export const A = () => <a href="/">x</a>;',
    "export const A = () => <a href={'/idioms'}>x</a>;",
    'export const A = (n: string) => <a href={`/idioms/${n}`}>x</a>;',
    "export const go = (router: { push: (p: string) => void }) => router.push('/jyutping');",
    'export const go = (router: { replace: (p: string) => void }, n: string) => router.replace(`/idioms/${n}`);',
  ])('should reject a page address written out: %s', async (code) => {
    expect(await isRejected(code)).toBe(true);
  });

  it.each([
    'export const A = () => <link href="/assets/favicon.png" />;',
    'export const A = () => <a href="https://github.com">x</a>;',
    'export const A = () => <a href="#guess">x</a>;',
    "export const s = 'a/b'.replace('/', '-');",
  ])('should allow what is not a page address: %s', async (code) => {
    expect(await isRejected(code)).toBe(false);
  });
});
