import { describe, expect, it } from 'vitest';
import { IconKeyboard } from '@tabler/icons-react';
import type { JyutpingProduct } from '@/features/jyutping/lib/jyutpingProducts';
import { addresses } from '@/lib/addresses';
import { render, screen, within } from '@/testing/test-utils';
import { JyutpingProductsSection } from './JyutpingProductsSection';

const createProduct = (
  label: string,
  overrides: Partial<JyutpingProduct> = {},
): JyutpingProduct => ({
  label,
  address: addresses.jyutpingPractice,
  description: `${label}嘅介紹`,
  icon: IconKeyboard,
  daily: false,
  onHome: true,
  homeTile: 'small',
  ...overrides,
});

const getTileNames = () =>
  screen
    .getAllByRole('link')
    .map((link) => within(link).getByRole('heading').textContent);

describe('JyutpingProductsSection', () => {
  it('should show the products of 粵拼 on the home page, in the order of the header', () => {
    render(<JyutpingProductsSection />);

    expect(
      screen.getByRole('heading', { level: 2, name: '玩下粵拼' }),
    ).toBeInTheDocument();
    expect(getTileNames()).toEqual([
      '粵拼Ladder',
      '粵拼Jyutdle',
      '粵拼練習',
      '粵拼轉換器',
    ]);
    expect(screen.getByRole('link', { name: /粵拼Ladder/ })).toHaveAttribute(
      'href',
      addresses.jyutpingLadder.path,
    );
  });

  it('should leave out a product that is not on the home page', () => {
    render(
      <JyutpingProductsSection
        products={[
          createProduct('甲'),
          createProduct('乙', { onHome: false }),
          createProduct('丙'),
        ]}
      />,
    );

    expect(getTileNames()).toEqual(['甲', '丙']);
  });

  it('should mark only the daily games as 每日一題', () => {
    render(
      <JyutpingProductsSection
        products={[createProduct('甲', { daily: true }), createProduct('乙')]}
      />,
    );

    expect(
      within(screen.getByRole('link', { name: /甲/ })).getByText('每日一題'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('link', { name: /乙/ })).queryByText('每日一題'),
    ).toBeNull();
  });
});
