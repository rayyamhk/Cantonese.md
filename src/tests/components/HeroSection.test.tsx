import { expect, it } from 'vitest';
import { HeroSection } from '@/components/features/content/HeroSection';
import type { Contributor } from '@/configurations/types';
import { createSummary } from '../mocks/summaries';
import { render, screen } from './test-utils';

const renderHero = (contributors: Contributor[]) =>
  render(
    <HeroSection
      entry={{ ...createSummary('菠蘿雞', { contributors }), content: '內容' }}
    />,
  );

it('should show the contributors', () => {
  renderHero([{ login: 'alice' }]);
  expect(screen.getByText('貢獻者')).toBeInTheDocument();
});

it('should hide the row when there are no contributors', () => {
  renderHero([]);
  expect(screen.queryByText('貢獻者')).not.toBeInTheDocument();
});
