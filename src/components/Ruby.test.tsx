import { describe, expect, it } from 'vitest';
import { render, screen } from '@/testing/test-utils';
import { Ruby, RubyReading } from './Ruby';

describe('Ruby', () => {
  it('should put the reading with its character, for the eye only', () => {
    const { container } = render(
      <p>
        <Ruby>
          行<RubyReading>hong4</RubyReading>
        </Ruby>
      </p>,
    );

    expect(container.querySelector('ruby')?.firstChild?.textContent).toBe('行');
    expect(container.querySelector('rt')).toHaveTextContent('hong4');
    expect(container.querySelector('rt')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    // Screen readers read the character alone
    expect(screen.getByText('行', { ignore: 'rt' })).toBeInTheDocument();
  });
});
