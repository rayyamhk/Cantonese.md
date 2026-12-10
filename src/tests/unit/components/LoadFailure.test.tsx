import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { LoadFailure } from '@/components/content/LoadFailure';
import { render, screen } from '@/testing/test-utils';

const getRetryButton = () => screen.getByRole('button', { name: '再試' });

describe('LoadFailure', () => {
  it('should report the failure', () => {
    render(<LoadFailure retry={() => {}} isRetrying={false} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      '載入失敗，遲啲再試下。',
    );
  });

  it('should try again', async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    render(<LoadFailure retry={retry} isRetrying={false} />);

    await user.click(getRetryButton());

    expect(retry).toHaveBeenCalledOnce();
  });

  it('should keep the focus but not try twice while trying again', async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    render(<LoadFailure retry={retry} isRetrying />);
    getRetryButton().focus();

    await user.click(getRetryButton());

    expect(getRetryButton()).toHaveFocus();
    expect(getRetryButton()).toHaveAttribute('aria-disabled', 'true');
    expect(retry).not.toHaveBeenCalled();
  });
});
