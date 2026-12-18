import { beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { onlineManager } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { setupFetchMock } from '@/testing/mocks/fetch';
import { createTestIdioms, createTestIdiom } from '@/testing/mocks/idioms';
import { render, screen, waitFor } from '@/testing/test-utils';
import { IdiomSuggestions } from './IdiomSuggestions';

const initialEntries = ['甲', '乙', '丙', '丁'].map((name) =>
  createTestIdiom(name),
);

const getCardNames = () =>
  screen
    .getAllByRole('button', { name: /^歇後語咭片/ })
    .map((card) => card.getAttribute('aria-label')?.split(': ')[1]);

// One for wide screens and one for phones
const getShuffleButtons = () =>
  screen.getAllByRole('button', { name: '換一批' });

const getShuffleButton = () => getShuffleButtons()[0]!;

const renderSuggestions = () =>
  render(<IdiomSuggestions initialEntries={initialEntries} />);

describe('IdiomSuggestions', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = userEvent.setup();
    // Only as many as it shows, so that a test knows what a shuffle gives
    setupFetchMock({ scenario: 'success', summaries: createTestIdioms(4) });
  });

  it('should show the initial entries without fetching anything', () => {
    renderSuggestions();

    expect(getCardNames()).toEqual(['甲', '乙', '丙', '丁']);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('should name both buttons', () => {
    renderSuggestions();
    expect(getShuffleButtons()).toHaveLength(2);
  });

  it('should replace the entries when shuffled', async () => {
    renderSuggestions();

    await user.click(getShuffleButton());

    await waitFor(() =>
      expect(getCardNames().toSorted()).toEqual(['001', '002', '003', '004']),
    );
  });

  it('should fetch once for several shuffles', async () => {
    renderSuggestions();

    await user.click(getShuffleButton());
    await waitFor(() => expect(getCardNames()).not.toContain('甲'));
    await user.click(getShuffleButton());

    expect(fetch).toHaveBeenCalledOnce();
  });

  it('should keep the entries and the focus while loading', async () => {
    setupFetchMock({ scenario: 'loading' });
    renderSuggestions();

    await user.click(getShuffleButton());
    await user.click(getShuffleButton());

    expect(getShuffleButton()).toHaveAttribute('aria-disabled', 'true');
    expect(getShuffleButton()).toHaveFocus();
    expect(getCardNames()).toEqual(['甲', '乙', '丙', '丁']);
    expect(document.querySelector('[aria-busy=true]')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('should keep the entries when loading fails, and try again', async () => {
    setupFetchMock({ scenario: 'network-error' });
    renderSuggestions();

    await user.click(getShuffleButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '載入失敗，遲啲再試下。',
    );
    expect(getCardNames()).toEqual(['甲', '乙', '丙', '丁']);

    setupFetchMock({ scenario: 'success', summaries: createTestIdioms(5) });
    await user.click(getShuffleButton());

    await waitFor(() => expect(getCardNames()).not.toContain('甲'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should fail instead of waiting when offline', async () => {
    setupFetchMock({ scenario: 'network-error' });
    onlineManager.setOnline(false);
    onTestFinished(() => onlineManager.setOnline(true));
    renderSuggestions();

    await user.click(getShuffleButton());

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
