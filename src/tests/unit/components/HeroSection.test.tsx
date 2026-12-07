import { expect, it } from 'vitest';
import { HeroSection } from '@/components/features/content/HeroSection';
import type { EntrySummary } from '@/configurations/types';
import { createSummary } from '../mocks/summaries';
import { render, screen } from './test-utils';

const renderHero = (overrides: Partial<EntrySummary<'idioms'>>) =>
  render(
    <HeroSection
      entry={{ ...createSummary('菠蘿雞', overrides), content: '內容' }}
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

it('should show the heading of its page', () => {
  renderHero({});
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('菠蘿雞');
});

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
