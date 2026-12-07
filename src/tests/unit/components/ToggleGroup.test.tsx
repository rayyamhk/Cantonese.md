import { expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/ToggleGroup';
import { render, screen } from './test-utils';

it.each([
  ['horizontal', 'ArrowRight'],
  ['vertical', 'ArrowDown'],
] as const)(
  'should move between %s items with %s',
  async (orientation, key) => {
    const user = userEvent.setup();
    render(
      <ToggleGroup orientation={orientation}>
        <ToggleGroupItem value="first">First</ToggleGroupItem>
        <ToggleGroupItem value="second">Second</ToggleGroupItem>
      </ToggleGroup>,
    );

    await user.click(screen.getByRole('button', { name: 'First' }));
    await user.keyboard(`{${key}}`);

    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
  },
);
