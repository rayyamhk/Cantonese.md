import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { AssistKeyboardSwitch } from '@/features/jyutping/components/AssistKeyboardSwitch';
import { render, screen, within } from '@/testing/test-utils';
import { useAssistSwitch } from './useAssistSwitch';

// A host of the switch, such as a game, named so two can be told apart
const Host = ({ name }: { name: string }) => {
  const { isOn, onChange } = useAssistSwitch();
  return (
    <section aria-label={name}>
      <AssistKeyboardSwitch isOn={isOn} onChange={onChange} />
    </section>
  );
};

const getSwitch = (host: string) =>
  within(screen.getByRole('region', { name: host })).getByRole('button', {
    name: '輔助鍵盤',
  });

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useAssistSwitch', () => {
  it('should be off at first', () => {
    render(<Host name="練習" />);

    expect(getSwitch('練習')).toHaveAttribute('aria-pressed', 'false');
  });

  it('should be one setting for every host, kept under one key', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Host name="練習" />
        <Host name="Jyutdle" />
      </>,
    );

    await user.click(getSwitch('練習'));
    expect(getSwitch('Jyutdle')).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('jyutping:assist-keyboard')).toBe('1');

    await user.click(getSwitch('Jyutdle'));
    expect(getSwitch('練習')).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem('jyutping:assist-keyboard')).toBeNull();
  });
});
