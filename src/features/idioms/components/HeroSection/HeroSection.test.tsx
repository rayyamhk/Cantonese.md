import { expect, it, onTestFinished, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { mockAudio } from '@/testing/mocks/audio';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { act, render, screen } from '@/testing/test-utils';
import { HeroSection } from './HeroSection';

const renderHero = (overrides: Partial<Idiom>) =>
  render(
    <HeroSection
      entry={{ ...createTestIdiom('菠蘿雞', overrides), content: '內容' }}
      jyutping={{
        isPressed: false,
        isLoading: false,
        hasFailed: false,
        converter: undefined,
        setPressed: () => {},
      }}
    >
      <h1>菠蘿雞</h1>
    </HeroSection>,
  );

it('should show the contributors', () => {
  renderHero({ contributors: [{ login: 'alice' }] });
  expect(screen.getByText('貢獻者')).toBeInTheDocument();
});

it('should hide the row when there are no contributors', () => {
  renderHero({ contributors: [] });
  expect(screen.queryByText('貢獻者')).not.toBeInTheDocument();
});

it('should link to the Markdown file on GitHub', () => {
  renderHero({ id: 'aaaaaaaaaaaa' }); // Unlike the file name

  expect(screen.getByText('編輯')).toHaveAttribute(
    'href',
    'https://github.com/rayyamhk/Cantonese.md/blob/main/src/contents/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E.md',
  );
});

it('should copy a readable link to the entry, and say so for a while', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  onTestFinished(() => void vi.useRealTimers());
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  renderHero({});

  await user.click(screen.getByRole('button', { name: '分享' }));

  expect(await navigator.clipboard.readText()).toBe(
    'https://cantonese.md/idioms/菠蘿雞',
  );
  expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();

  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByRole('button', { name: '分享' })).toBeInTheDocument();
});

it('should show the days on which the entry was added and last updated', () => {
  const { container } = renderHero({
    createdAt: '2026-04-02T12:34:56.000Z',
    updatedAt: '2026-04-10T12:34:56.000Z',
  });

  // Nothing but the day
  const days = screen.getAllByRole('time').map((time) => time.textContent);
  expect(days).toEqual(['2026-04-02', '2026-04-10']);

  // Each next to its own label
  expect(container).toHaveTextContent('創建日期2026-04-02');
  expect(container).toHaveTextContent('最後更新2026-04-10');
});

it('should play the whole idiom reading in sentence mode and toggle to pause', async () => {
  const audio = mockAudio();
  onTestFinished(() => void vi.restoreAllMocks());
  const user = userEvent.setup();
  renderHero({
    term: '阿茂',
    termJyutping: 'aa3 mau6',
    answer: '整餅',
    answerJyutping: 'zing2 beng2',
  });

  await user.click(screen.getByRole('button', { name: '聽讀音' }));
  expect(audio.getPlayed()).toEqual(['aa3']);
  expect(audio.getPlaybackRates()).toEqual([1.25]);
  expect(screen.getByRole('button', { name: '暫停' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  for (const expected of [
    ['aa3', 'mau6'],
    ['aa3', 'mau6', 'zing2'],
    ['aa3', 'mau6', 'zing2', 'beng2'],
  ]) {
    act(() => audio.end());
    expect(audio.getPlayed()).toEqual(expected);
  }
  act(() => audio.end());
  expect(screen.getByRole('button', { name: '聽讀音' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  // Clicking while playing pauses
  await user.click(screen.getByRole('button', { name: '聽讀音' }));
  await user.click(screen.getByRole('button', { name: '暫停' }));
  expect(audio.pause).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: '聽讀音' })).toBeInTheDocument();
});
