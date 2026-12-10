import { beforeEach, describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { render, screen, within } from '@/testing/test-utils';
import { IdiomCard } from './IdiomCard';

let user: ReturnType<typeof userEvent.setup>;

// Two cards, as in a grid, so that the focus can leave the first one
const renderCards = () =>
  render(
    <>
      <IdiomCard summary={createTestIdiom('菠蘿雞')} />
      <IdiomCard summary={createTestIdiom('賣魚佬沖涼')} />
    </>,
  );

const getCard = (term: string) =>
  screen.getByRole('button', { name: `歇後語咭片: ${term}` });

// The link on the back of the first card
const getLink = () =>
  within(getCard('菠蘿雞')).getByRole('link', {
    name: '深入瞭解',
    hidden: true,
  });

beforeEach(() => {
  user = userEvent.setup();
});

// Turning it under the mouse or a finger is tested in a browser, which animates it
describe('IdiomCard by keyboard', () => {
  it('should turn with Space and back with Enter', async () => {
    renderCards();
    await user.tab();
    expect(getCard('菠蘿雞')).toHaveFocus();

    await user.keyboard(' ');
    expect(getCard('菠蘿雞')).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Enter}');
    expect(getCard('菠蘿雞')).toHaveAttribute('aria-expanded', 'false');
  });

  it('should not reach the back before the card has turned', async () => {
    renderCards();
    await user.tab();
    await user.tab();

    expect(getCard('賣魚佬沖涼')).toHaveFocus();
  });

  it('should reach the link on the back once turned, and stay turned', async () => {
    renderCards();
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();

    expect(getLink()).toHaveFocus();
    expect(getCard('菠蘿雞')).toHaveAttribute('aria-expanded', 'true');
  });

  it('should lead from the link to its entry, without turning back', async () => {
    renderCards();
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();
    await user.keyboard('{Enter}');

    expect(getLink()).toHaveAttribute(
      'href',
      `/idioms/${encodeURIComponent('菠蘿雞')}`,
    );
    expect(getCard('菠蘿雞')).toHaveAttribute('aria-expanded', 'true');
  });

  it('should turn back once the focus leaves it', async () => {
    renderCards();
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();
    await user.tab();

    expect(getCard('賣魚佬沖涼')).toHaveFocus();
    expect(getCard('菠蘿雞')).toHaveAttribute('aria-expanded', 'false');
  });
});
