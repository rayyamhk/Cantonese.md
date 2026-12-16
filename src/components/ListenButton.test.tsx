import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { mockAudio } from '@/testing/mocks/audio';
import { act, render, screen } from '@/testing/test-utils';
import { ListenButton } from './ListenButton';

describe('ListenButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should play its syllables on click and clear active state when finished', async () => {
    const audio = mockAudio();
    const user = userEvent.setup();
    render(<ListenButton syllables={['aa3', 'mau6']}>聽讀音</ListenButton>);

    const button = screen.getByRole('button', { name: '聽讀音' });
    expect(audio.getPlayed()).toEqual([]);
    expect(button).not.toHaveAttribute('data-playing');

    await user.click(button);
    expect(audio.getPlayed()).toEqual(['aa3']);
    expect(button).toHaveAttribute('data-playing', '');

    act(() => audio.end());
    await vi.waitFor(() => expect(audio.getPlayed()).toEqual(['aa3', 'mau6']));
    act(() => audio.end());
    expect(button).not.toHaveAttribute('data-playing');
  });

  it('should stop another ListenButton on the same page when clicked', async () => {
    const audio = mockAudio();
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
    expect(audio.pause).toHaveBeenCalledOnce();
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
      <ListenButton syllables={['meu1', 'bon2']} mode="sentence">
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

  it('should restart on repeat click in character mode', async () => {
    const audio = mockAudio();
    const user = userEvent.setup();
    render(
      <ListenButton syllables={['aa3', 'mau6']} mode="character">
        聽讀音
      </ListenButton>,
    );

    const button = screen.getByRole('button', { name: '聽讀音' });
    await user.click(button);
    expect(button).not.toHaveAttribute('aria-pressed');

    await user.click(button);
    expect(audio.pause).toHaveBeenCalledOnce();
    expect(audio.getPlayed()).toEqual(['aa3', 'aa3']);
    expect(button).toHaveAttribute('data-playing', '');
  });

  it('should play faster and toggle to pause on a second click in sentence mode', async () => {
    const audio = mockAudio();
    const user = userEvent.setup();
    render(
      <ListenButton syllables={['aa3', 'mau6']} mode="sentence">
        聽讀音
      </ListenButton>,
    );

    const playButton = screen.getByRole('button', { name: '聽讀音' });
    expect(playButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(playButton);
    expect(audio.getPlayed()).toEqual(['aa3']);
    expect(audio.getPlaybackRates()).toEqual([1.25]);
    const pauseButton = screen.getByRole('button', { name: '暫停' });
    expect(pauseButton).toHaveAttribute('aria-pressed', 'true');
    expect(pauseButton).toHaveAttribute('data-playing', '');

    // Clicking again pauses and returns to 聽讀音
    await user.click(pauseButton);
    expect(audio.pause).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: '聽讀音' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('should stop playing when syllables change', async () => {
    const audio = mockAudio();
    const user = userEvent.setup();
    const { rerender } = render(
      <ListenButton syllables={['aa3', 'mau6']} mode="sentence">
        聽讀音
      </ListenButton>,
    );

    await user.click(screen.getByRole('button', { name: '聽讀音' }));
    expect(screen.getByRole('button', { name: '暫停' })).toBeInTheDocument();

    rerender(
      <ListenButton syllables={['ngan4', 'hong4']} mode="sentence">
        聽讀音
      </ListenButton>,
    );
    expect(audio.pause).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: '聽讀音' })).toBeInTheDocument();
  });
});
