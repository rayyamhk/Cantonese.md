import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { AssistKeyStatuses } from '@/features/jyutping/lib/assistKeyboard';
import { render, screen, within } from '@/testing/test-utils';
import { AssistKeyboard } from './AssistKeyboard';
import {
  DEFAULT_KEY_CLASS_NAME,
  type KeyStatusColours,
  type KeyStatusProps,
} from './JyutpingToneRow';

// The host's own colours, which a status map always comes with
const STATUS_COLOURS: KeyStatusColours = {
  correct: { key: 'host-correct', subtext: 'host-correct-subtext' },
  present: { key: 'host-present', subtext: 'host-present-subtext' },
  absent: { key: 'host-absent', subtext: 'host-absent-subtext' },
};

type PlainHostProps = {
  initialText?: string;
  statuses?: AssistKeyStatuses;
  refusePiece?: (piece: string) => boolean;
  onSubmit?: (text: string) => void;
};

// A plain text-box host with no game logic, so AssistKeyboard is tested on its own
const PlainHost = ({
  initialText = '',
  statuses,
  refusePiece,
  onSubmit = vi.fn(),
}: PlainHostProps) => {
  const [text, setText] = useState(initialText);
  const statusProps: KeyStatusProps = statuses
    ? { statuses, statusColours: STATUS_COLOURS }
    : {};

  return (
    <div>
      <input
        aria-label="粵拼輸入"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <AssistKeyboard
        text={text}
        {...statusProps}
        onPiece={(piece) => {
          if (refusePiece?.(piece)) return;
          setText((current) => current + piece);
        }}
        onBackspace={(count) => {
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

  it('should build m4 with taps only using 無聲母 and nasal m', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '無聲母' }));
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

  it('should support 無聲母 and 無韻尾 together for standalone vowels like aa1', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '無聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    expect(input).toHaveValue('aa');

    await user.click(screen.getByRole('button', { name: '無韻尾' }));
    expect(input).toHaveValue('aa');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    );
    expect(input).toHaveValue('aa1');
  });

  it('should remove a piece at a time with ⌫ and step back over 無聲母 and 無韻尾', async () => {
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

    // Tap 無韻尾, then ⌫ should undo only 無韻尾 without deleting aa
    await user.click(screen.getByRole('button', { name: '無韻尾' }));
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('gwaa');
    expect(screen.getByRole('button', { name: '無韻尾' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('gw');
    expect(screen.getByRole('button', { name: '韻母 aa' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    // Tap 無聲母, then ⌫ should undo only 無聲母 without changing text
    await user.click(screen.getByRole('button', { name: '無聲母' }));
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();
  });

  it('should go back one step with ⌫ after a tone on a syllable with 無韻尾', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '聲母 s' }));
    await user.click(screen.getByRole('button', { name: '韻母 i' }));
    await user.click(screen.getByRole('button', { name: '無韻尾' }));
    await user.click(screen.getByRole('button', { name: /^第 1 聲/ }));
    expect(input).toHaveValue('si1');

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('si');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '刪除' }));
    expect(input).toHaveValue('si');
    expect(screen.getByRole('button', { name: '無韻尾' })).toBeInTheDocument();
  });

  it('should go back to 韻母 with ⌫ after a nasal picked after 無聲母', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '無聲母' }));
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

    await user.click(screen.getByRole('button', { name: '無聲母' }));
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
    await user.click(screen.getByRole('button', { name: '無聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 m' }));
    expect(input).toHaveValue('');

    // Typed from outside, so a lone m may still be an initial and waits at 韻母
    await user.type(input, 'm');
    expect(input).toHaveValue('m');
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：韻母' }),
    ).toBeInTheDocument();
  });

  it('should forget 無聲母 and 無韻尾 when the text changes from outside', async () => {
    const user = userEvent.setup();
    render(<PlainHost />);

    const input = screen.getByLabelText('粵拼輸入');
    await user.click(screen.getByRole('button', { name: '無聲母' }));
    await user.click(screen.getByRole('button', { name: '韻母 aa' }));
    await user.click(screen.getByRole('button', { name: '無韻尾' }));
    await user.click(screen.getByRole('button', { name: /^第 1 聲/ }));
    expect(input).toHaveValue('aa1');

    // As when a host clears its text after a guess is submitted
    await user.clear(input);
    expect(
      screen.getByRole('group', { name: '粵拼輔助鍵盤：聲母' }),
    ).toBeInTheDocument();

    await user.type(input, 'aa');
    expect(screen.getByRole('button', { name: '無韻尾' })).toBeInTheDocument();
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

    // After 無聲母, a refused nasal keeps the keyboard on 韻母
    await user.click(screen.getByRole('button', { name: '無聲母' }));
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

  it('should show ruled-out piece styling and full tone colours from a status map, and stay plain without one', async () => {
    const user = userEvent.setup();
    const statuses: AssistKeyStatuses = {
      g: 'absent',
      b: 'correct',
      a: 'absent',
      n: 'absent',
      '1': 'correct',
      '2': 'present',
      '6': 'absent',
    };

    const { unmount } = render(<PlainHost statuses={statuses} />);

    // Initial step: gw is ruled out and still tappable; b stays plain (never green)
    const gwKey = screen.getByRole('button', { name: '聲母 gw（唔喺入面）' });
    expect(gwKey).toHaveClass(STATUS_COLOURS.absent.key);
    const bKey = screen.getByRole('button', { name: '聲母 b' });
    expect(bKey).toHaveClass(DEFAULT_KEY_CLASS_NAME);
    expect(bKey).not.toHaveClass(STATUS_COLOURS.correct.key);

    // Tapping a ruled-out key still works
    await user.click(gwKey);
    expect(screen.getByLabelText('粵拼輸入')).toHaveValue('gw');

    // Nucleus step: aa is ruled out, e is plain
    const aaKey = screen.getByRole('button', { name: '韻母 aa（唔喺入面）' });
    expect(aaKey).toHaveClass(STATUS_COLOURS.absent.key);
    expect(screen.getByRole('button', { name: '韻母 e' })).toHaveClass(
      DEFAULT_KEY_CLASS_NAME,
    );

    await user.click(aaKey);

    // Coda step: ng (aang) is ruled out, i (aai) and 無韻尾 are plain
    const aangKey = screen.getByRole('button', {
      name: '韻尾 ng（aang）（唔喺入面）',
    });
    expect(aangKey).toHaveClass(STATUS_COLOURS.absent.key);
    expect(screen.getByRole('button', { name: '韻尾 i（aai）' })).toHaveClass(
      DEFAULT_KEY_CLASS_NAME,
    );
    expect(screen.getByRole('button', { name: '無韻尾' })).toHaveClass(
      DEFAULT_KEY_CLASS_NAME,
    );

    await user.click(aangKey);

    // Tone step: tones take full colour from the map
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調，聲調正確）' }),
    ).toHaveClass(STATUS_COLOURS.correct.key);
    expect(
      screen.getByRole('button', { name: '第 2 聲（史，陰調，同組聲調）' }),
    ).toHaveClass(STATUS_COLOURS.present.key);
    expect(
      screen.getByRole('button', { name: '第 3 聲（試，陰調）' }),
    ).toHaveClass(DEFAULT_KEY_CLASS_NAME);
    expect(
      screen.getByRole('button', {
        name: '第 6 聲（事，陽調，唔係呢組聲調）',
      }),
    ).toHaveClass(STATUS_COLOURS.absent.key);

    unmount();

    // Without a status map, every key is plain
    render(<PlainHost initialText="gwaang" />);
    const group = screen.getByRole('group', { name: '粵拼輔助鍵盤：聲調' });
    for (const button of within(group).getAllByRole('button')) {
      expect(button.getAttribute('aria-label')).not.toContain('唔喺入面');
      expect(button.getAttribute('aria-label')).not.toContain('聲調正確');
    }
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    ).toHaveClass(DEFAULT_KEY_CLASS_NAME);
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
    await user.click(screen.getByRole('button', { name: '無韻尾' }));
    assertActionsAndStep('聲調');
  });
});
