import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { mockVoice } from '@/testing/mocks/voice';
import { act, fireEvent, render, screen } from '@/testing/test-utils';
import { ListenButton } from './ListenButton';

describe('ListenButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should play its syllables on click and clear active state when finished', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(<ListenButton syllables={['aa3', 'mau6']}>聽讀音</ListenButton>);

    const button = screen.getByRole('button', { name: '聽讀音' });
    expect(voice.getSaid()).toEqual([]);
    expect(button).not.toHaveAttribute('data-playing');

    await user.click(button);
    expect(voice.getSaid()).toEqual(['aa3']);
    expect(button).toHaveAttribute('data-playing', '');

    act(() => voice.end());
    await vi.waitFor(() => expect(voice.getSaid()).toEqual(['aa3', 'mau6']));
    act(() => voice.end());
    expect(button).not.toHaveAttribute('data-playing');
  });

  it('should stop another ListenButton on the same page when clicked', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(
      <>
        <ListenButton syllables={['si1']} aria-label="聽詩" />
        <ListenButton syllables={['si2']} aria-label="聽史" />
      </>,
    );

    const first = screen.getByRole('button', { name: '聽詩' });
    const second = screen.getByRole('button', { name: '聽史' });

    await user.click(first);
    expect(first).toHaveAttribute('data-playing', '');
    expect(second).not.toHaveAttribute('data-playing');

    await user.click(second);
    expect(voice.getCutShort()).toEqual(['si1']);
    expect(first).not.toHaveAttribute('data-playing');
    expect(second).toHaveAttribute('data-playing', '');
  });

  it('should be disabled when there are no syllables to play', () => {
    render(<ListenButton syllables={[]}>聽讀音</ListenButton>);

    expect(screen.getByRole('button', { name: '聽讀音' })).toBeDisabled();
  });

  // meu1 and bon2 have no recording
  it('should be disabled, and say why, when its syllable has no recording', () => {
    render(
      <ListenButton syllables={['meu1']} aria-label="聽「喵」meu1 讀音" />,
    );

    const button = screen.getByRole('button', { name: '聽「喵」meu1 讀音' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('未有 meu1 嘅錄音');
  });

  it('should say so in place of its label when none of its syllables has a recording', () => {
    render(
      <ListenButton
        syllables={['meu1', 'bon2']}
        pace="sentence"
        pressAgain="stop"
      >
        聽讀音
      </ListenButton>,
    );

    expect(screen.getByRole('button', { name: '未有錄音' })).toBeDisabled();
  });

  it('should stay enabled when some of its syllables have a recording', () => {
    render(<ListenButton syllables={['ngan4', 'meu1']}>聽讀音</ListenButton>);

    const button = screen.getByRole('button', { name: '聽讀音' });
    expect(button).toBeEnabled();
    expect(button).not.toHaveAccessibleDescription();
  });

  it('should start again from the first syllable when pressed again', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(<ListenButton syllables={['aa3', 'mau6']}>聽讀音</ListenButton>);

    const button = screen.getByRole('button', { name: '聽讀音' });
    await user.click(button);
    expect(button).not.toHaveAttribute('aria-pressed');

    await user.click(button);
    expect(voice.getCutShort()).toEqual(['aa3']);
    expect(voice.getSaid()).toEqual(['aa3', 'aa3']);
    expect(button).toHaveAttribute('data-playing', '');
  });

  it('should play a syllable at a time, with a pause between them, by default', () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const voice = mockVoice();
    render(<ListenButton syllables={['aa3', 'mau6']}>聽讀音</ListenButton>);

    fireEvent.click(screen.getByRole('button', { name: '聽讀音' }));
    act(() => voice.end());
    expect(voice.getSaid()).toEqual(['aa3']);

    act(() => vi.advanceTimersByTime(100));
    expect(voice.getSaid()).toEqual(['aa3', 'mau6']);
    expect(voice.getRates()).toEqual([1, 1]);
  });

  it('should play faster, with no pause, at the pace of a sentence', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(
      <ListenButton syllables={['aa3', 'mau6']} pace="sentence">
        聽讀音
      </ListenButton>,
    );

    const button = screen.getByRole('button', { name: '聽讀音' });
    await user.click(button);
    act(() => voice.end());
    expect(voice.getSaid()).toEqual(['aa3', 'mau6']);
    expect(voice.getRates()).toEqual([1.25, 1.25]);

    // Pressing it again still starts again
    await user.click(button);
    expect(voice.getSaid()).toEqual(['aa3', 'mau6', 'aa3']);
  });

  it('should toggle to 暫停 and stop on a second press when pressing again stops', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    render(
      <ListenButton syllables={['aa3', 'mau6']} pressAgain="stop">
        聽讀音
      </ListenButton>,
    );

    const playButton = screen.getByRole('button', { name: '聽讀音' });
    expect(playButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(playButton);
    expect(voice.getSaid()).toEqual(['aa3']);
    expect(voice.getRates()).toEqual([1]);
    const pauseButton = screen.getByRole('button', { name: '暫停' });
    expect(pauseButton).toHaveAttribute('aria-pressed', 'true');
    expect(pauseButton).toHaveAttribute('data-playing', '');

    // Clicking again pauses and returns to 聽讀音
    await user.click(pauseButton);
    expect(voice.getCutShort()).toEqual(['aa3']);
    expect(screen.getByRole('button', { name: '聽讀音' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('should stop playing when syllables change', async () => {
    const voice = mockVoice();
    const user = userEvent.setup();
    const { rerender } = render(
      <ListenButton
        syllables={['aa3', 'mau6']}
        pace="sentence"
        pressAgain="stop"
      >
        聽讀音
      </ListenButton>,
    );

    await user.click(screen.getByRole('button', { name: '聽讀音' }));
    expect(screen.getByRole('button', { name: '暫停' })).toBeInTheDocument();

    rerender(
      <ListenButton
        syllables={['ngan4', 'hong4']}
        pace="sentence"
        pressAgain="stop"
      >
        聽讀音
      </ListenButton>,
    );
    expect(voice.getCutShort()).toEqual(['aa3']);
    expect(screen.getByRole('button', { name: '聽讀音' })).toBeInTheDocument();
  });
});
