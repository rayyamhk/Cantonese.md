import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { getDay } from '@/features/jyutping/lib/dailySchedule';
import type { WordleSchedule } from '@/features/jyutping/lib/wordleSchedule';
import { dataAddresses } from '@/lib/addresses';
import { render, screen } from '@/testing/test-utils';
import { JyutpingWordle } from './JyutpingWordle';

const sampleReadings: AcceptedReadings = {
  餐: ['caan1'],
  山: ['saan1'],
  殘: ['caan4'],
  早: ['zou2'],
};

const today = getDay(Date.now());
const sampleSchedule: WordleSchedule = {
  [today]: '餐 caan1',
};

const mockFetchData = (
  overrides?: Partial<Record<string, () => Promise<Response>>>,
) => {
  vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = typeof input === 'string' ? input : String(input);
    if (overrides?.[url]) {
      return overrides[url]();
    }
    if (url === dataAddresses.acceptedReadings) {
      return Promise.resolve(
        new Response(JSON.stringify(sampleReadings), { status: 200 }),
      );
    }
    if (url === dataAddresses.wordleSchedule) {
      return Promise.resolve(
        new Response(JSON.stringify(sampleSchedule), { status: 200 }),
      );
    }
    return Promise.resolve(new Response('Not found', { status: 404 }));
  });
};

beforeEach(() => {
  localStorage.clear();
  mockFetchData();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('JyutpingWordle', () => {
  it('should render the daily board, keyboard tone anchors, and disabled unused letters', async () => {
    render(<JyutpingWordle />);

    expect(
      await screen.findByRole('group', { name: /粵拼Wordle 拼字格，共 5 格/ }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'q（粵拼唔用）' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'r（粵拼唔用）' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'v（粵拼唔用）' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'x（粵拼唔用）' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: '第 1 聲（詩，陰調）' }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: '第 6 聲（事，陽調）' }),
    ).toBeEnabled();
  });

  it('should play via keyboard, reject invalid/duplicate guesses, win, and persist across reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<JyutpingWordle />);

    await screen.findByRole('group', { name: /粵拼Wordle 拼字格/ });

    // Submit missing tone
    await user.keyboard('caan{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent(
      '記得最後加聲調（1–6）。',
    );

    // Submit invalid syllable caan5 → smart nudge explains caan has no tone 5
    await user.keyboard('5{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent(
      '「caan」冇第 5 聲，試下其他聲調。',
    );

    // Backspace and submit valid wrong guess caan4
    await user.keyboard('{Backspace}4{Enter}');
    expect(
      screen.getByRole('button', {
        name: '第 4 聲（時，陽調，唔係呢組聲調）',
      }),
    ).toBeVisible();
    // Untried tone 5 stays uncolored
    expect(
      screen.getByRole('button', { name: '第 5 聲（市，陽調）' }),
    ).toBeVisible();

    // Duplicate guess rejected
    await user.keyboard('caan4{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent(
      '你已經估過呢個音喇。',
    );

    // Reload mid-game preserves guess 1
    unmount();
    render(<JyutpingWordle />);
    await screen.findByRole('group', { name: /粵拼Wordle 拼字格/ });
    expect(
      screen.getByRole('button', {
        name: '第 4 聲（時，陽調，唔係呢組聲調）',
      }),
    ).toBeVisible();

    // Guess exact target caan1 to win
    await user.keyboard('caan1{Enter}');
    expect(screen.getByText('估中咗！用咗 2 / 6 次')).toBeVisible();
    expect(screen.getByText('餐')).toBeVisible();
  });

  it('should show two-stage live character preview and digraph underlines while typing', async () => {
    const user = userEvent.setup();
    const { container } = render(<JyutpingWordle />);

    await screen.findByRole('group', { name: /粵拼Wordle 拼字格/ });

    // No digraph underlines on empty board
    expect(container.querySelectorAll('[data-digraph]')).toHaveLength(0);

    // Typing caan shows live digraph underline for 'aa' and stage-1 tone preview chips
    await user.keyboard('caan');
    expect(container.querySelectorAll('[data-digraph]')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '選第 1 聲：餐' })).toBeVisible();
    expect(screen.getByRole('button', { name: '選第 4 聲：殘' })).toBeVisible();

    // Tapping a preview tone chip enters that tone and switches to stage-2 preview
    await user.click(screen.getByRole('button', { name: '選第 4 聲：殘' }));
    expect(screen.getByLabelText('拼字預覽：殘 caan4')).toBeVisible();
  });

  it('should pre-fill a starter word before guess 1 and hide the button after submitting', async () => {
    const user = userEvent.setup();
    render(<JyutpingWordle />);

    await screen.findByRole('group', { name: /粵拼Wordle 拼字格/ });

    const starterBtn = screen.getByRole('button', {
      name: '唔知點開波？試個起手字',
    });
    await user.click(starterBtn);

    // Pre-fills 'saan1' (山), never today's target 'caan1'
    expect(screen.getByLabelText('拼字預覽：山 saan1')).toBeVisible();

    // Submitting guess 1 hides the starter button
    await user.keyboard('{Enter}');
    expect(
      screen.queryByRole('button', { name: '唔知點開波？試個起手字' }),
    ).not.toBeInTheDocument();
  });
});
