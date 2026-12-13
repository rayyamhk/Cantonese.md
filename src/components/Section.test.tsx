import { describe, expect, it } from 'vitest';
import { render, screen } from '@/testing/test-utils';
import { Section } from './Section';

describe('Section', () => {
  it('should make its title a heading', () => {
    render(<Section title="標題">內容</Section>);

    expect(
      screen.getByRole('heading', { level: 2, name: '標題' }),
    ).toBeInTheDocument();
  });

  // Even an empty header would leave space above the content
  it('should show no header without a title, subtitle or action', () => {
    render(
      <Section title="">
        <p>內容</p>
      </Section>,
    );

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByText('內容').previousElementSibling).toBeNull();
  });
});
