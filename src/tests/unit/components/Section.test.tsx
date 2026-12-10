import { describe, expect, it } from 'vitest';
import { Section } from '@/components/Section';
import { render, screen } from '@/testing/test-utils';

describe('Section', () => {
  it('should make a string title its heading', () => {
    render(<Section title="標題">內容</Section>);

    expect(
      screen.getByRole('heading', { level: 2, name: '標題' }),
    ).toBeInTheDocument();
  });

  it('should show any other title as it is', () => {
    render(
      <Section
        title={
          <div>
            <h3>標題</h3>
            <span>徽章</span>
          </div>
        }
      >
        內容
      </Section>,
    );

    expect(
      screen.getByRole('heading', { level: 3, name: '標題' }),
    ).toBeInTheDocument();
    expect(screen.getByText('徽章')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('should show no header without a title, subtitle or action', () => {
    const { container } = render(<Section title="">內容</Section>);

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(container.querySelector('.mb-8')).not.toBeInTheDocument();
  });
});
