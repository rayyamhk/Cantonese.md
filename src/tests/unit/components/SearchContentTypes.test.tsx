// Searches two content types, of which the second exists only in these tests

import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { SearchModal } from '@/components/features/search/SearchModal';
import { createSummary } from '../mocks/summaries';
import { render, screen, waitFor } from './test-utils';

vi.mock('next/router', () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock(import('@/configurations/registry'), async (importOriginal) => {
  const { idioms } = (await importOriginal()).contentRegistry;
  const slangs = { ...idioms, contentType: 'slangs', label: '俚語' };

  return {
    contentRegistry: { idioms, slangs },
    contentTypes: ['idioms', 'slangs'],
  } as object;
});

vi.mock(import('@/configurations/searchProviders'), async (importOriginal) => {
  const { idioms } = (await importOriginal()).searchProviders;
  return { searchProviders: { idioms, slangs: idioms } } as object;
});

vi.mock(import('@/configurations/renderers'), async (importOriginal) => {
  const { idioms } = (await importOriginal()).renderers;
  return { renderers: { idioms, slangs: idioms } } as object;
});

type Reply = 'loaded' | 'failed' | 'loading';

const bodies: Record<string, unknown> = {
  '/api/idioms.json': [createSummary('水浸眼眉')],
  '/api/slangs.json': [{ ...createSummary('水皮'), contentType: 'slangs' }],
};

const setReplies = (replies: { idioms: Reply; slangs: Reply }) => {
  const statuses = {
    '/api/idioms.json': replies.idioms,
    '/api/slangs.json': replies.slangs,
  };

  globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
    const url = String(input) as keyof typeof statuses;
    if (statuses[url] === 'loading') return new Promise<Response>(() => {});

    const status = statuses[url] === 'loaded' ? 200 : 500;
    return Promise.resolve(Response.json(bodies[url], { status }));
  });
};

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  user = userEvent.setup();
  setReplies({ idioms: 'loaded', slangs: 'loaded' });
});

// For checking what does not change when replies arrive
const waitForReplies = () => new Promise((resolve) => setTimeout(resolve, 20));

const search = async () => {
  render(<SearchModal open onOpenChange={() => {}} />);
  await user.type(screen.getByPlaceholderText('搜尋文字或粵拼...'), '水');
};

const getTerms = () =>
  screen
    .queryAllByRole('option')
    .map(({ textContent }) => /水浸眼眉|水皮/.exec(textContent)?.[0]);

const getScope = () => screen.getByRole('combobox', { name: '搜尋範圍' });

const chooseScope = async (label: string) => {
  await user.click(getScope());
  await user.click(await screen.findByRole('option', { name: label }));
  await waitFor(() => expect(getScope()).toHaveTextContent(label));
  await waitFor(() =>
    expect(screen.queryByRole('option', { name: label })).toBeNull(),
  );
};

it('should find entries of every content type', async () => {
  await search();

  await waitFor(() => expect(getTerms()).toEqual(['水浸眼眉', '水皮']));
});

it.each([
  ['歇後語', ['水浸眼眉']],
  ['俚語', ['水皮']],
])('should only find entries of %s within that scope', async (label, terms) => {
  await search();
  await waitFor(() => expect(getTerms()).toHaveLength(2));
  await chooseScope(label);

  expect(getTerms()).toEqual(terms);
});

it.each([
  { idioms: 'loaded', slangs: 'loading' },
  { idioms: 'loading', slangs: 'loaded' },
] as const)('should wait for every content type (%o)', async (replies) => {
  setReplies(replies);
  await search();
  await waitForReplies();

  expect(screen.getByRole('status')).toHaveTextContent('搜尋中...');
  expect(getTerms()).toEqual([]);
});

it.each([
  { idioms: 'loaded', slangs: 'failed' },
  { idioms: 'failed', slangs: 'loaded' },
  { idioms: 'loading', slangs: 'failed' },
  { idioms: 'failed', slangs: 'loading' },
] as const)('should fail when one content type fails (%o)', async (replies) => {
  setReplies(replies);
  await search();

  expect(await screen.findByText('搜尋失敗，遲啲再試下。')).toBeVisible();
  expect(getTerms()).toEqual([]);
});

const failThenRetry = async (replies: { idioms: Reply; slangs: Reply }) => {
  setReplies({ idioms: 'failed', slangs: 'failed' });
  await search();
  const button = await screen.findByRole('button', { name: '再試' });

  setReplies(replies);
  await user.click(button);

  return button;
};

it.each([
  { idioms: 'loaded', slangs: 'failed' },
  { idioms: 'failed', slangs: 'loaded' },
] as const)(
  'should offer another retry until all are loaded (%o)',
  async (replies) => {
    const button = await failThenRetry(replies);
    await waitForReplies();

    await waitFor(() =>
      expect(button).not.toHaveAttribute('aria-disabled', 'true'),
    );
    expect(button).toHaveFocus();
    expect(screen.getByText('搜尋失敗，遲啲再試下。')).toBeVisible();
  },
);

it.each([
  { idioms: 'failed', slangs: 'loading' },
  { idioms: 'loading', slangs: 'failed' },
  { idioms: 'loaded', slangs: 'loading' },
  { idioms: 'loading', slangs: 'loaded' },
] as const)(
  'should keep retrying until all have an answer (%o)',
  async (replies) => {
    const button = await failThenRetry(replies);
    await waitForReplies();

    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('搜尋中...');
  },
);

it('should find entries once a retry has loaded all', async () => {
  await failThenRetry({ idioms: 'loaded', slangs: 'loaded' });

  await waitFor(() => expect(getTerms()).toEqual(['水浸眼眉', '水皮']));
});
