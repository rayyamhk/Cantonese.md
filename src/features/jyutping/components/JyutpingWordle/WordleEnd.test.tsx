import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import {
  buildWordleDictionary,
  createWordle,
  submitGuess,
} from '@/features/jyutping/lib/jyutpingWordle';
import { render, screen, within } from '@/testing/test-utils';
import { WordleEnd } from './WordleEnd';

describe('WordleEnd', () => {
  it('should render featured character, homophones, tone family, minimal pairs, share button, and report link', async () => {
    const dict = buildWordleDictionary({
      saan1: { shown: '山', characters: '山刪喰' },
      saan2: { shown: '散', characters: '散' },
      saam1: { shown: '三', characters: '三' },
      san1: { shown: '身', characters: '身' },
    });
    const target = { character: '山', syllable: 'saan1' };
    const won = submitGuess(createWordle(target), 'saan1', dict).state;
    const onAnnounce = vi.fn();
    const user = userEvent.setup();

    render(
      <WordleEnd
        day="2026-12-14"
        state={won}
        dictionary={dict}
        onAnnounce={onAnnounce}
        next={<div>next-day</div>}
      />,
    );

    expect(screen.getByText('估中咗！用咗 1 / 6 次')).toBeVisible();
    expect(screen.getByText('聲母：s ・ 韻母：aan ・ 第 1 聲')).toBeVisible();
    expect(screen.getByText('同音字（saan1）')).toBeVisible();
    expect(screen.getByText('刪')).toBeVisible();
    expect(screen.queryByText('喰')).not.toBeInTheDocument();
    expect(screen.getByText('同音唔同調')).toBeVisible();
    expect(screen.getByText('易撈亂對比')).toBeVisible();
    expect(screen.getByText('三')).toBeVisible();
    expect(
      screen.getByRole('link', { name: '讀音有錯？話我哋知' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: '分享成績' }));
    expect(onAnnounce).toHaveBeenCalled();
  });

  it('should omit the breakdown box when a target has no homophones, tone family, or minimal pairs', () => {
    const dict = buildWordleDictionary({
      di1: { shown: '啲', characters: '啲' },
    });
    const target = { character: '啲', syllable: 'di1' };
    const won = submitGuess(createWordle(target), 'di1', dict).state;

    const { container } = render(
      <WordleEnd
        day="2027-02-08"
        state={won}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    expect(container.querySelector('.bg-muted\\/35')).toBeNull();
  });

  it('should show close-guess explanations above homophones on win and loss, and omit the heading when none exist', () => {
    const dict = buildWordleDictionary({
      nei5: { shown: '你', characters: '你餌' },
      lei5: { shown: '李', characters: '李' },
      lei2: { shown: null, characters: '離' },
      hou2: { shown: null, characters: '好' },
      nei1: { shown: null, characters: '呢' },
      nei4: { shown: null, characters: '泥' },
      nei6: { shown: null, characters: '膩' },
    });
    const target = { character: '你', syllable: 'nei5' };
    let state = createWordle(target);
    state = submitGuess(state, 'lei5', dict).state;
    state = submitGuess(state, 'lei2', dict).state;
    state = submitGuess(state, 'hou2', dict).state;
    state = submitGuess(state, 'nei5', dict).state;

    const { container } = render(
      <WordleEnd
        day="2026-12-14"
        state={state}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    const closeSection = screen.getByText('你估過嘅近音').parentElement!;
    expect(screen.getByText('你估過嘅近音')).toBeVisible();
    expect(within(closeSection).getByText('lei5、lei2')).toBeVisible();
    expect(within(closeSection).getByText(/好多人將 n 讀成 l。/)).toBeVisible();
    expect(
      within(closeSection).getByText(/2 升到高（史），5 升到中（市）。/),
    ).toBeVisible();
    expect(within(closeSection).queryByText(/hou2/)).not.toBeInTheDocument();

    // Appears above homophones in document order
    const text = container.textContent ?? '';
    expect(text.indexOf('你估過嘅近音')).toBeLessThan(
      text.indexOf('同音字（nei5）'),
    );
  });

  it('should show the breakdown box when only close-guess explanations exist', () => {
    const dict = buildWordleDictionary({
      di1: { shown: null, characters: '啲' },
      ti1: { shown: null, characters: '梯' },
    });
    const target = { character: '啲', syllable: 'di1' };
    let state = createWordle(target);
    state = submitGuess(state, 'ti1', dict).state;
    state = submitGuess(state, 'di1', dict).state;

    const { container } = render(
      <WordleEnd
        day="2027-02-08"
        state={state}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    expect(container.querySelector('.bg-muted\\/35')).not.toBeNull();
    expect(screen.getByText('你估過嘅近音')).toBeVisible();
    expect(screen.getByText(/d 唔噴氣，t 噴氣。/)).toBeVisible();
  });

  it('should show commonMistakes reason instead of label for similar sounds, and keep label when none applies', () => {
    const dict = buildWordleDictionary({
      saan1: { shown: '山', characters: '山' },
      san1: { shown: '身', characters: '身' },
      saam1: { shown: '三', characters: '三' },
      zoeng6: { shown: '象', characters: '象' },
      zong6: { shown: '撞', characters: '撞' },
    });

    const saanWon = submitGuess(
      createWordle({ character: '山', syllable: 'saan1' }),
      'saan1',
      dict,
    ).state;
    const { unmount } = render(
      <WordleEnd
        day="2026-12-14"
        state={saanWon}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    expect(screen.getByText('aa 長（三），a 短（心）。')).toBeVisible();
    expect(
      screen.getByText('收 m 要合埋嘴（三），收 n 唔使（山）。'),
    ).toBeVisible();
    expect(screen.queryByText('長短元音')).not.toBeInTheDocument();
    expect(screen.queryByText('韻尾對比')).not.toBeInTheDocument();
    unmount();

    const zoengWon = submitGuess(
      createWordle({ character: '象', syllable: 'zoeng6' }),
      'zoeng6',
      dict,
    ).state;
    render(
      <WordleEnd
        day="2026-12-15"
        state={zoengWon}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    const zongItem = screen.getByText('zong6').closest('li')!;
    expect(within(zongItem).getByText('韻母對比')).toBeVisible();
  });

  it('should name the answer character in wrong-tone explanations and avoid comparing a character with itself', () => {
    const dict = buildWordleDictionary({
      ji2: { shown: '椅', characters: '椅' },
      ji6: { shown: '二', characters: '二' },
      ji4: { shown: '兒', characters: '兒' },
      si4: { shown: '時', characters: '時' },
      si1: { shown: '詩', characters: '詩' },
    });

    let jiState = createWordle({ character: '椅', syllable: 'ji2' });
    jiState = submitGuess(jiState, 'ji6', dict).state;
    jiState = submitGuess(jiState, 'ji4', dict).state;
    jiState = submitGuess(jiState, 'ji2', dict).state;

    const { unmount } = render(
      <WordleEnd
        day="2026-12-14"
        state={jiState}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === 'LI' &&
          element.textContent === 'ji6、ji4：「椅」同「史」一樣，係第 2 聲。',
      ),
    ).toBeVisible();
    unmount();

    let siState = createWordle({ character: '時', syllable: 'si4' });
    siState = submitGuess(siState, 'si1', dict).state;
    siState = submitGuess(siState, 'si4', dict).state;

    render(
      <WordleEnd
        day="2027-05-31"
        state={siState}
        dictionary={dict}
        onAnnounce={vi.fn()}
        next={<div>next-day</div>}
      />,
    );

    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === 'LI' &&
          element.textContent === 'si1：「時」係第 4 聲。',
      ),
    ).toBeVisible();
  });
});
