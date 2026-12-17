import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, within } from '@/testing/test-utils';
import { AssistKeyboard } from './AssistKeyboard';
import {
  DEFAULT_KEY_CLASS_NAME,
  RULED_OUT_KEY_CLASS_NAME,
  type ToneMark,
} from './JyutpingToneRow';

// The host's own marks for some tones
const TONE_MARKS: Record<number, ToneMark> = {
  1: {
    label: 'host-one',
    keyClassName: 'host-one-key',
    subtextClassName: 'host-one-subtext',
  },
  2: {
    label: 'host-two',
    keyClassName: 'host-two-key',
    subtextClassName: 'host-two-subtext',
  },
};

type PlainHostProps = {
  initialText?: string;
  maxLength?: number;
  isRuledOut?: (piece: string) => boolean;
  toneMark?: (tone: number) => ToneMark | undefined;
  refusePiece?: (piece: string) => boolean;
  onBackspace?: (count: number) => void;
  onSubmit?: (text: string) => void;
};

// A plain text-box host with no game logic, so AssistKeyboard is tested on its own
const PlainHost = ({
  initialText = '',
  maxLength = 99,
  isRuledOut,
  toneMark,
  refusePiece,
  onBackspace,
  onSubmit = vi.fn(),
}: PlainHostProps) => {
  const [text, setText] = useState(initialText);

  return (
    <div>
      <input
        aria-label="粵拼輸入"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <AssistKeyboard
        text={text}
        maxLength={maxLength}
        isRuledOut={isRuledOut}
        toneMark={toneMark}
        onPiece={(piece) => {
          if (refusePiece?.(piece)) return;
          setText((current) => current + piece);
        }}
        onBackspace={(count) => {
          onBackspace?.(count);
          setText((current) =>
            current.slice(0, Math.max(0, current.length - count)),
          );
        }}
        onSubmit={() => onSubmit(text)}
      />
    </div>
  );
};

describe('AssistKeyboard', () => {
  it('should build gwaang3 with taps only and return to 聲母', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<PlainHost onSubmit={onSubmit} />);

    const input = screen.getByLabelText('粵拼輸入');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '聲母 gw' }));
    expect(input).toHaveValue('gw');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    expect(input).toHaveValue('gwaa');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();

    const codaButton = screen.getByRole('button', { name: '韻尾 ng（aang）' });
    expect(codaButton).toHaveTextContent('aang');
    await user.click(codaButton);
    expect(input).toHaveValue('gwaang');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: '第 3 聲（試，陰調）' }),
    );
    expect(input).toHaveValue('gwaang3');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '提交' }));
    expect(onSubmit).toHaveBeenCalledWith('gwaang3');
  });

  it('should build m4 with taps only using 冇聲母 and nasal m', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '韻母 m' }));
    expect(input).toHaveValue('m');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: '第 4 聲（時，陽調）' }),
    );
    expect(input).toHaveValue('m4');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();
  });

  it('should support 冇聲母 and 冇韻尾 together for standalone vowels like aa1', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    expect(input).toHaveValue('aa');

    await user.click(screen.getByRole('button', { name: '冇韻尾' }));
    expect(input).toHaveValue('aa');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    );
    expect(input).toHaveValue('aa1');
  });

  it('should remove a piece at a time with ⌫ and step back over 冇聲母 and 冇韻尾', async () => {
    const user = userEvent.setup();
    render(<PlainHost initialText="gwaang3" />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('gwaang');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('gwaa');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();

    // Tap 冇韻尾, then ⌫ should undo only 冇韻尾 without deleting aa
    await user.click(screen.getByRole('button', { name: '冇韻尾' }));
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('gwaa');
    expect(screen.getByRole('button', { name: '冇韻尾' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('gw');
    expect(screen.getByRole('button', { name: '韻母 aa' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    // Tap 冇聲母, then ⌫ should undo only 冇聲母 without changing text
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();
  });

  it('should tell the host when ⌫ has nothing to remove, and not when it steps back over 冇聲母 or 冇韻尾', async () => {
    const user = userEvent.setup();
    const onBackspace = vi.fn();
    render(<PlainHost onBackspace={onBackspace} />);

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(onBackspace).toHaveBeenCalledExactlyOnceWith(0);
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    onBackspace.mockClear();
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(onBackspace).not.toHaveBeenCalled();
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '聲母 s' }));
    await user.click(screen.getByRole('button', { name: '韻母 i' }));
    await user.click(screen.getByRole('button', { name: '冇韻尾' }));
    onBackspace.mockClear();
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(onBackspace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '冇韻尾' })).toBeInTheDocument();
  });

  it('should go back one step with ⌫ after a tone on a syllable with 冇韻尾', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '聲母 s' }));
    await user.click(screen.getByRole('button', { name: '韻母 i' }));
    await user.click(screen.getByRole('button', { name: '冇韻尾' }));
    await user.click(screen.getByRole('button', { name: /^第 1 聲/ }));
    expect(input).toHaveValue('si1');

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('si');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('si');
    expect(screen.getByRole('button', { name: '冇韻尾' })).toBeInTheDocument();
  });

  it('should go back to 韻母 with ⌫ after a nasal picked after 冇聲母', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 m' }));
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
  });

  it('should not keep a refused nasal as a nasal once m is typed as an initial', async () => {
    const user = userEvent.setup();
    let refusals = 0;
    render(
      <PlainHost refusePiece={(piece) => piece === 'm' && refusals++ === 0} />,
    );

    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 m' }));
    await user.click(screen.getByRole('button', { name: '刪除' }));
    await user.click(screen.getByRole('button', { name: '聲母 m' }));

    expect(screen.getByLabelText('粵拼輸入')).toHaveValue('m');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
  });

  it('should not treat text typed later as the piece the host refused', async () => {
    const user = userEvent.setup();
    render(<PlainHost refusePiece={(piece) => piece === 'm'} />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 m' }));
    expect(input).toHaveValue('');

    // Typed from outside, so a lone m may still be an initial and waits at 韻母
    await user.type(input, 'm');
    expect(input).toHaveValue('m');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
  });

  it('should forget 冇聲母 and 冇韻尾 when the text changes from outside', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    await user.click(screen.getByRole('button', { name: '冇韻尾' }));
    await user.click(screen.getByRole('button', { name: /^第 1 聲/ }));
    expect(input).toHaveValue('aa1');

    // As when a host clears its text after a guess is submitted
    await user.clear(input);
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    await user.type(input, 'aa');
    expect(screen.getByRole('button', { name: '冇韻尾' })).toBeInTheDocument();
  });

  it('should leave the step unchanged when the host refuses a piece', async () => {
    const user = userEvent.setup();
    render(
      <PlainHost refusePiece={(piece) => piece === 'gw' || piece === 'm'} />,
    );

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '聲母 gw' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    // After 冇聲母, a refused nasal keeps the keyboard on 韻母
    await user.click(screen.getByRole('button', { name: '冇聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 m' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
  });

  it('should follow text changed from outside the keyboard', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.type(input, 'gw');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '韻母 aa' })).toBeInTheDocument();

    await user.type(input, 'aa');
    expect(
      screen.getByRole('button', { name: '韻尾 ng（aang）' }),
    ).toBeInTheDocument();

    await user.type(input, 'ng');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.type(input, '3');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();
  });

  it('should style the pieces the host rules out, and mark the tones as the host says, and stay plain without them', async () => {
    const user = userEvent.setup();
    const ruledOutPieces = new Set(['gw', 'aa', 'ng']);

    const { unmount } = render(
      <PlainHost
        isRuledOut={(piece) => ruledOutPieces.has(piece)}
        toneMark={(tone) => TONE_MARKS[tone]}
      />,
    );

    // Initial step: gw is ruled out and still tappable; g is plain
    const gwKey = screen.getByRole('button', { name: '聲母 gw（唔喺入面）' });
    expect(gwKey).toHaveClass(RULED_OUT_KEY_CLASS_NAME);
    expect(screen.getByRole('button', { name: '聲母 g' })).toHaveClass(
      DEFAULT_KEY_CLASS_NAME,
    );

    // Tapping a ruled-out key still works
    await user.click(gwKey);
    expect(screen.getByLabelText('粵拼輸入')).toHaveValue('gw');

    // Nucleus step: aa is ruled out, e is plain
    const aaKey = screen.getByRole('button', { name: '韻母 aa（唔喺入面）' });
    expect(aaKey).toHaveClass(RULED_OUT_KEY_CLASS_NAME);
    expect(screen.getByRole('button', { name: '韻母 e' })).toHaveClass(
      DEFAULT_KEY_CLASS_NAME,
    );

    await user.click(aaKey);

    // Coda step: ng (aang) is ruled out, i (aai) and 冇韻尾 are plain
    const aangKey = screen.getByRole('button', {
      name: '韻尾 ng（aang）（唔喺入面）',
    });
    expect(aangKey).toHaveClass(RULED_OUT_KEY_CLASS_NAME);
    expect(screen.getByRole('button', { name: '韻尾 i（aai）' })).toHaveClass(
      DEFAULT_KEY_CLASS_NAME,
    );
    expect(screen.getByRole('button', { name: '冇韻尾' })).toHaveClass(
      DEFAULT_KEY_CLASS_NAME,
    );

    await user.click(aangKey);

    // Tone step: the tones the host marks take its words and classes
    const oneKey = screen.getByRole('button', {
      name: '第 1 聲（詩，陰調，host-one）',
    });
    expect(oneKey).toHaveClass(TONE_MARKS[1]!.keyClassName);
    expect(within(oneKey).getByText('詩')).toHaveClass(
      TONE_MARKS[1]!.subtextClassName,
    );
    expect(
      screen.getByRole('button', { name: '第 2 聲（史，陰調，host-two）' }),
    ).toHaveClass(TONE_MARKS[2]!.keyClassName);
    expect(
      screen.getByRole('button', { name: '第 3 聲（試，陰調）' }),
    ).toHaveClass(DEFAULT_KEY_CLASS_NAME);

    unmount();

    // Without a predicate or tone marks, every key is plain
    render(<PlainHost initialText="gwaang" />);
    const group = screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' });
    for (const button of within(group).getAllByRole('button')) {
      expect(button.getAttribute('aria-label')).not.toContain('唔喺入面');
      expect(button.getAttribute('aria-label')).not.toContain('host-');
    }
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    ).toHaveClass(DEFAULT_KEY_CLASS_NAME);
  });

  it('should not offer a piece that takes the text past the maximum length', async () => {
    const user = userEvent.setup();
    render(<PlainHost maxLength={4} />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '聲母 gw' }));

    // Two letters in and a tone to come, so only one more letter fits
    const aaKey = screen.getByRole('button', { name: '韻母 aa' });
    expect(aaKey).toBeDisabled();
    expect(screen.getByRole('button', { name: '韻母 a' })).toBeEnabled();
    await user.click(aaKey);
    expect(input).toHaveValue('gw');

    // No letter fits after gwo, but 冇韻尾 leads on to the tone
    await user.click(screen.getByRole('button', { name: '韻母 o' }));
    expect(screen.getByRole('button', { name: '冇韻尾' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '韻尾 i（oi）' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '冇韻尾' }));
    await user.click(screen.getByRole('button', { name: /^第 3 聲/ }));
    expect(input).toHaveValue('gwo3');

    // Nothing more fits, but ⌫ and 提交 still work
    expect(screen.getByRole('button', { name: '聲母 b' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '刪除' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '提交' })).toBeEnabled();
  });

  it('should not offer a tone when the text is already at the maximum length', () => {
    render(<PlainHost initialText="gwaang" maxLength={6} />);

    const group = screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' });
    const tones = within(group)
      .getAllByRole('button')
      .filter((button) => /^第 \d 聲/.test(button.ariaLabel ?? ''));
    expect(tones).toHaveLength(6);
    for (const tone of tones) {
      expect(tone).toBeDisabled();
    }
  });

  it('should offer every piece and tone when the host sets no maximum length', () => {
    render(
      <AssistKeyboard
        text={'gwaang3 '.repeat(20)}
        onPiece={vi.fn()}
        onBackspace={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeEnabled();
    }
  });

  it('should do nothing on any key, 提交 or 刪除 while disabled, and still show its step', async () => {
    const user = userEvent.setup();
    const onPiece = vi.fn();
    const onBackspace = vi.fn();
    const onSubmit = vi.fn();
    render(
      <AssistKeyboard
        text="gw"
        disabled
        onPiece={onPiece}
        onBackspace={onBackspace}
        onSubmit={onSubmit}
      />,
    );

    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
    }
    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    await user.click(screen.getByRole('button', { name: '刪除' }));
    await user.click(screen.getByRole('button', { name: '提交' }));
    expect(onPiece).not.toHaveBeenCalled();
    expect(onBackspace).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should show 提交 and 刪除 and the step indicator on every step', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const assertActionsAndStep = (expectedStep: '聲母' | '韻母' | '聲調') => {
      const group = screen.getByRole('group', {
        name: `粵拼輔助鍵盤：${expectedStep}`,
      });
      expect(within(group).getByText(expectedStep)).toHaveAttribute(
        'aria-current',
        'step',
      );
      expect(
        within(group).getByRole('button', { name: '提交' }),
      ).toBeInTheDocument();
      expect(
        within(group).getByRole('button', { name: '刪除' }),
      ).toBeInTheDocument();
    };

    assertActionsAndStep('聲母');
    await user.click(screen.getByRole('button', { name: '聲母 s' }));
    assertActionsAndStep('韻母');
    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    assertActionsAndStep('韻母');
    await user.click(screen.getByRole('button', { name: '冇韻尾' }));
    assertActionsAndStep('聲調');
  });
});
