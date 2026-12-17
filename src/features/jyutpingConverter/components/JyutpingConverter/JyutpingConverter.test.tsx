import { act } from 'react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import {
  loadJyutpingConverter,
  type JyutpingConverter as ConverterEngine,
} from '@/lib/jyutpingConverter';
import { mockVoice } from '@/testing/mocks/voice';
import { render, screen } from '@/testing/test-utils';
import { JyutpingConverter } from './JyutpingConverter';

vi.mock(import('@/lib/jyutpingConverter'), async (importOriginal) => ({
  ...(await importOriginal()),
  loadJyutpingConverter: vi.fn(),
}));

// The reading to-jyutping picks for each character
const dictionary: Record<string, string> = {
  我: 'ngo5',
  哋: 'dei6',
  銀: 'ngan4',
  行: 'hong4',
};

const converter: ConverterEngine = {
  getJyutpingList: (text) =>
    Array.from(text, (character) => [character, dictionary[character] ?? null]),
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

// What the ruby view shows over each character
const getRubyReadings = () =>
  [...document.querySelectorAll('rt')].map(({ textContent }) => textContent);

describe('JyutpingConverter', () => {
  it('should say where the Jyutping will show before anything is typed', async () => {
    render(<JyutpingConverter />);

    expect(getTextBox()).toHaveAttribute('placeholder');
    expect(await screen.findByText('0/500')).toBeInTheDocument();
    expect(screen.getByText('打字之後，粵拼會喺度出現。')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '複製' })).toBeNull();
    expect(document.querySelector('ruby')).toBeNull();
  });

  it('should offer examples to try, and convert the one pressed', async () => {
    render(<JyutpingConverter />);

    await user.click(
      screen.getByRole('button', { name: '我哋去銀行攞錢，跟住去行街。' }),
    );

    expect(getTextBox()).toHaveValue('我哋去銀行攞錢，跟住去行街。');
    expect(
      await screen.findByRole('button', { name: '複製' }),
    ).toBeInTheDocument();
    expect(getRubyReadings()).toContain('ngan4');
  });

  it('should clear the text, ready to type again', async () => {
    render(<JyutpingConverter />);
    expect(screen.queryByRole('button', { name: '清除' })).toBeNull();
    await user.type(getTextBox(), '我哋');
    await findPlainLine('ngo5 dei6');

    await user.click(screen.getByRole('button', { name: '清除' }));

    expect(getTextBox()).toHaveValue('');
    expect(getTextBox()).toHaveFocus();
    expect(screen.getByText('打字之後，粵拼會喺度出現。')).toBeInTheDocument();
  });

  it('should convert as it is typed', async () => {
    render(<JyutpingConverter />);

    await user.type(getTextBox(), '我哋');

    expect(await findPlainLine('ngo5 dei6')).toBeInTheDocument();
    expect(getRubyReadings()).toEqual(['ngo5', 'dei6']);
    expect(screen.getByText('2/500')).toBeInTheDocument();
  });

  it('should keep at most 500 characters', async () => {
    render(<JyutpingConverter />);

    getTextBox().focus();
    await user.paste('我'.repeat(501));

    expect(getTextBox()).toHaveValue('我'.repeat(500));
    expect(screen.getByText('500/500')).toBeInTheDocument();
  });

  it('should note that the Jyutping may be wrong', async () => {
    render(<JyutpingConverter />);

    await user.type(getTextBox(), '我');

    expect(
      await screen.findByText(
        '粵拼由程式自動生成，未必完全準確，多音字尤其要留意。',
      ),
    ).toBeInTheDocument();
    // The credit to to-jyutping is on 關於我哋
    expect(screen.queryByRole('link')).toBeNull();
  });

  it("should show only to-jyutping's reading, with no character to press", async () => {
    render(<JyutpingConverter />);

    await user.type(getTextBox(), '銀行');
    await findPlainLine('ngan4 hong4');

    expect(getRubyReadings()).toEqual(['ngan4', 'hong4']);
    // The characters, with their readings over them
    const rubyView = document.querySelector('ruby')!.parentElement!;
    expect(rubyView.querySelector('button, [role=button]')).toBeNull();
  });

  it('should copy the Jyutping, and say so for a while', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => void vi.useRealTimers());
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<JyutpingConverter />);
    await user.type(getTextBox(), '我哋');
    await findPlainLine('ngo5 dei6');

    await user.click(screen.getByRole('button', { name: '複製' }));

    expect(await navigator.clipboard.readText()).toBe('ngo5 dei6');
    expect(screen.getByRole('button', { name: '已複製' })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('button', { name: '複製' })).toBeInTheDocument();
  });

  it('should play the converted syllables, and disable 聽讀音 when there are none', async () => {
    const voice = mockVoice();
    onTestFinished(() => void vi.restoreAllMocks());
    render(<JyutpingConverter />);

    expect(screen.queryByRole('button', { name: '聽讀音' })).toBeNull();

    await user.type(getTextBox(), 'Hello');
    expect(
      await screen.findByRole('button', { name: '聽讀音' }),
    ).toBeDisabled();

    await user.clear(getTextBox());
    await user.type(getTextBox(), '我哋');
    await findPlainLine('ngo5 dei6');

    const listen = screen.getByRole('button', { name: '聽讀音' });
    expect(listen).toBeEnabled();
    await user.click(listen);
    expect(voice.getSaid()).toEqual(['ngo5']);
    expect(voice.getRates()).toEqual([1.25]);

    await user.click(screen.getByRole('button', { name: '暫停' }));
    expect(voice.getCutShort()).toEqual(['ngo5']);
    expect(screen.getByRole('button', { name: '聽讀音' })).toBeInTheDocument();
  });

  describe('loading to-jyutping', () => {
    it('should let the reader type meanwhile, and convert once it arrives', async () => {
      let arrive: (converter: ConverterEngine) => void = () => {};
      vi.mocked(loadJyutpingConverter).mockReturnValue(
        new Promise((resolve) => (arrive = resolve)),
      );
      render(<JyutpingConverter />);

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
      render(<JyutpingConverter />);

      await vi.waitFor(() => expect(loadJyutpingConverter).toHaveBeenCalled());
    });

    it('should say so when it fails, and load it again on 再試', async () => {
      vi.mocked(loadJyutpingConverter).mockRejectedValueOnce(
        new Error('Offline'),
      );
      render(<JyutpingConverter />);

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      await user.type(getTextBox(), '我');
      await user.click(screen.getByRole('button', { name: '再試' }));

      expect(await findPlainLine('ngo5')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(loadJyutpingConverter).toHaveBeenCalledTimes(2);
    });
  });
});
