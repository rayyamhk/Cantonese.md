import { beforeEach, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { useJyutpingReadings } from '@/features/idioms/hooks/useJyutpingReadings';
import { addresses } from '@/lib/addresses';
import {
  loadJyutpingConverter,
  type JyutpingConverter,
} from '@/lib/jyutpingConverter';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { render, screen } from '@/testing/test-utils';
import { HeroSection } from './HeroSection';

vi.mock(import('@/lib/jyutpingConverter'), async (importOriginal) => ({
  ...(await importOriginal()),
  loadJyutpingConverter: vi.fn(),
}));

const converter: JyutpingConverter = {
  getJyutpingList: (text) =>
    Array.from(text, (character) => [character, `${character}1`]),
  getJyutpingCandidates: (text) =>
    Array.from(text, (character) => [character, [`${character}1`]]),
};

let user: ReturnType<typeof userEvent.setup>;

// The download fails the first time and works after that
beforeEach(() => {
  user = userEvent.setup();
  vi.mocked(loadJyutpingConverter)
    .mockReset()
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValue(converter);
});

const Entry = ({ term }: { term: string }) => {
  const entry = { ...createTestIdiom(term), content: '內容' };
  const jyutping = useJyutpingReadings(addresses.idiom(entry.fileName).path);
  return (
    <HeroSection entry={entry} jyutping={jyutping}>
      <h1>{term}</h1>
    </HeroSection>
  );
};

const getToggle = () => screen.getByRole('button', { name: '顯示粵拼' });

const failureMessage = '載入粵拼失敗，請再試';

const pressAndFail = async () => {
  const view = render(<Entry term="菠蘿雞" />);
  await user.click(getToggle());
  await screen.findByRole('alert');
  return view;
};

it('should turn off and say so when to-jyutping fails to load', async () => {
  await pressAndFail();

  expect(screen.getByRole('alert')).toHaveTextContent(failureMessage);
  expect(getToggle()).toHaveAttribute('aria-pressed', 'false');
  expect(getToggle()).toHaveAttribute('aria-busy', 'false');
  expect(screen.queryByText('粵拼由程式自動標註，或有錯漏')).toBeNull();
});

it('should try again when pressed again, and drop the message once loaded', async () => {
  await pressAndFail();
  await user.click(getToggle());

  expect(
    await screen.findByText('粵拼由程式自動標註，或有錯漏'),
  ).toBeInTheDocument();
  expect(getToggle()).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(loadJyutpingConverter).toHaveBeenCalledTimes(2);
});

it('should drop the message on another entry', async () => {
  const { rerender } = await pressAndFail();
  rerender(<Entry term="一個酸梅兩個核" />);

  expect(screen.queryByRole('alert')).toBeNull();
  expect(getToggle()).toHaveAttribute('aria-pressed', 'false');
});
