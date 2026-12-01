import { onlineManager } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { Suggestions } from '@/components/features/content/Suggestions';
import { setupFetchMock } from '../mocks/fetch';
import { createSummaries, createSummary } from '../mocks/summaries';
import { render, screen, waitFor } from './test-utils';

const initialEntries = ['甲', '乙', '丙', '丁'].map((name) =>
  createSummary(name),
);

const getCardNames = () =>
  screen
    .getAllByRole('button', { name: /^歇後語咭片/ })
    .map((card) => card.getAttribute('aria-label')?.split(': ')[1]);

// One for wide screens and one for phones
const getShuffleButtons = () =>
  screen.getAllByRole('button', { name: '換一批' });

const getShuffleButton = () => getShuffleButtons()[0]!;

const renderSuggestions = (currentFileName = '001') =>
  render(
    <Suggestions
      contentType="idioms"
      initialEntries={initialEntries}
      currentFileName={currentFileName}
    />,
  );

describe('Suggestions', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = userEvent.setup();
    // Enough entries for four suggestions besides the current one
    setupFetchMock({ scenario: 'success', summaries: createSummaries(5) });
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

  it('should replace the entries when shuffled, without the current one', async () => {
    renderSuggestions('001');

    await user.click(getShuffleButton());

    await waitFor(() =>
      expect(getCardNames().toSorted()).toEqual(['002', '003', '004', '005']),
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

    setupFetchMock({ scenario: 'success', summaries: createSummaries(5) });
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

  it('should start over when the current entry changes', async () => {
    const { rerender } = renderSuggestions('001');
    await user.click(getShuffleButton());
    await waitFor(() => expect(getCardNames()).not.toContain('甲'));

    rerender(
      <Suggestions
        contentType="idioms"
        initialEntries={[createSummary('戊')]}
        currentFileName="002"
      />,
    );

    expect(getCardNames()).toEqual(['戊']);
  });

  it('should ignore a shuffle that finishes after the entry changed', async () => {
    let respond: (response: Response) => void = () => undefined;
    globalThis.fetch = vi.fn<typeof fetch>(
      () => new Promise((resolve) => (respond = resolve)),
    );
    const { rerender } = renderSuggestions('001');
    await user.click(getShuffleButton());

    rerender(
      <Suggestions
        contentType="idioms"
        initialEntries={[createSummary('戊')]}
        currentFileName="002"
      />,
    );
    respond(new Response(JSON.stringify(createSummaries(5))));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(getCardNames()).toEqual(['戊']);
  });
});
