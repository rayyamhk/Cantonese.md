import { act } from 'react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import {
  loadJyutpingConverter,
  type JyutpingConverter,
} from '@/lib/jyutpingConverter';
import { render, screen, within } from '@/testing/test-utils';
import { TextConverter } from './TextConverter';

vi.mock(import('@/lib/jyutpingConverter'), async (importOriginal) => ({
  ...(await importOriginal()),
  loadJyutpingConverter: vi.fn(),
}));

// The reading to-jyutping picks, then every candidate in its order
const dictionary: Record<string, [string, ...string[]]> = {
  我: ['ngo5', 'ngo5'],
  哋: ['dei6', 'dei6'],
  銀: ['ngan4', 'ngan4', 'ngan2'],
  行: ['hong4', 'hong4', 'haang4', 'hang4'],
};

const converter: JyutpingConverter = {
  getJyutpingList: (text) =>
    Array.from(text, (character) => [
      character,
      dictionary[character]?.[0] ?? null,
    ]),
  getJyutpingCandidates: (text) =>
    Array.from(text, (character) => [
      character,
      dictionary[character]?.slice(1) ?? [],
    ]),
};

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  user = userEvent.setup();
  vi.mocked(loadJyutpingConverter).mockReset().mockResolvedValue(converter);
});

const getTextBox = () => screen.getByRole('textbox', { name: '要轉換嘅文字' });

// The Jyutping alone, as it is copied, not a reading over a character
const findPlainLine = async (line: string) =>
  await screen.findByText(line, { ignore: 'rt, script, style' });

const getReadingButton = (character: string, reading: string) =>
  screen.getByRole('button', {
    name: `${character}，而家讀 ${reading}，揀其他讀音`,
  });

// What the ruby view shows over each character
const getRubyReadings = () =>
  [...document.querySelectorAll('rt')].map(({ textContent }) => textContent);

describe('TextConverter', () => {
  it('should show nothing but the text box before anything is typed', async () => {
    render(<TextConverter />);

    expect(getTextBox()).toHaveAttribute('placeholder');
    expect(await screen.findByText('0/500')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '複製' })).toBeNull();
    expect(document.querySelector('ruby')).toBeNull();
  });

  it('should convert as it is typed', async () => {
    render(<TextConverter />);

    await user.type(getTextBox(), '我哋');

    expect(await findPlainLine('ngo5 dei6')).toBeInTheDocument();
    expect(getRubyReadings()).toEqual(['ngo5', 'dei6']);
    expect(screen.getByText('2/500')).toBeInTheDocument();
  });

  it('should keep at most 500 characters', async () => {
    render(<TextConverter />);

    getTextBox().focus();
    await user.paste('我'.repeat(501));

    expect(getTextBox()).toHaveValue('我'.repeat(500));
    expect(screen.getByText('500/500')).toBeInTheDocument();
  });

  it('should say where the Jyutping comes from, under the output', async () => {
    render(<TextConverter />);

    await user.type(getTextBox(), '我');

    expect(
      await screen.findByRole('link', { name: /to-jyutping/ }),
    ).toHaveAttribute('href', 'https://github.com/CanCLID/to-jyutping');
    expect(screen.getByText(/未必準確/)).toBeInTheDocument();
  });

  describe('a character with more than one reading', () => {
    it('should be a button, unlike one with a single reading', async () => {
      render(<TextConverter />);

      await user.type(getTextBox(), '我行');
      await findPlainLine('ngo5 hong4');

      expect(getReadingButton('行', 'hong4')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /^我，/ }),
      ).not.toBeInTheDocument();
    });

    it('should offer every candidate, with the current one marked', async () => {
      render(<TextConverter />);
      await user.type(getTextBox(), '行');
      await findPlainLine('hong4');

      await user.click(getReadingButton('行', 'hong4'));
      const candidates = within(await screen.findByRole('dialog'))
        .getAllByRole('button')
        .map((button) => [
          button.textContent,
          button.getAttribute('aria-pressed'),
        ]);

      expect(candidates).toEqual([
        ['hong4', 'true'],
        ['haang4', 'false'],
        ['hang4', 'false'],
      ]);
    });

    it('should change both views to the reading chosen, and close', async () => {
      render(<TextConverter />);
      await user.type(getTextBox(), '銀行');
      await findPlainLine('ngan4 hong4');

      await user.click(getReadingButton('行', 'hong4'));
      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'haang4' }));

      expect(await findPlainLine('ngan4 haang4')).toBeInTheDocument();
      expect(getRubyReadings()).toEqual(['ngan4', 'haang4']);
      expect(getReadingButton('行', 'haang4')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('should forget every choice once the text is edited', async () => {
      render(<TextConverter />);
      await user.type(getTextBox(), '行');
      await findPlainLine('hong4');
      await user.click(getReadingButton('行', 'hong4'));
      await user.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'haang4',
        }),
      );
      await findPlainLine('haang4');

      await user.type(getTextBox(), '我');

      expect(await findPlainLine('hong4 ngo5')).toBeInTheDocument();
    });
  });

  it('should copy the Jyutping, and say so for a while', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => void vi.useRealTimers());
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<TextConverter />);
    await user.type(getTextBox(), '我哋');
    await findPlainLine('ngo5 dei6');

    await user.click(screen.getByRole('button', { name: '複製' }));

    expect(await navigator.clipboard.readText()).toBe('ngo5 dei6');
    expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('button', { name: '複製' })).toBeInTheDocument();
  });

  describe('loading to-jyutping', () => {
    it('should let the reader type meanwhile, and convert once it arrives', async () => {
      let arrive: (converter: JyutpingConverter) => void = () => {};
      vi.mocked(loadJyutpingConverter).mockReturnValue(
        new Promise((resolve) => (arrive = resolve)),
      );
      render(<TextConverter />);

      await user.type(getTextBox(), '我');
      expect(
        document.querySelector('[data-slot=skeleton]'),
      ).toBeInTheDocument();
      expect(
        screen.queryByText('ngo5', { ignore: 'rt, script, style' }),
      ).toBeNull();

      act(() => arrive(converter));

      expect(await findPlainLine('ngo5')).toBeInTheDocument();
      expect(document.querySelector('[data-slot=skeleton]')).toBeNull();
    });

    it('should start as soon as the page opens', async () => {
      render(<TextConverter />);

      await vi.waitFor(() => expect(loadJyutpingConverter).toHaveBeenCalled());
    });

    it('should say so when it fails, and load it again on 再試', async () => {
      vi.mocked(loadJyutpingConverter).mockRejectedValueOnce(
        new Error('Offline'),
      );
      render(<TextConverter />);

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      await user.type(getTextBox(), '我');
      await user.click(screen.getByRole('button', { name: '再試' }));

      expect(await findPlainLine('ngo5')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(loadJyutpingConverter).toHaveBeenCalledTimes(2);
    });
  });
});
