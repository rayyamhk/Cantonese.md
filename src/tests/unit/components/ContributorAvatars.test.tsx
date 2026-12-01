import userEvent from '@testing-library/user-event';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { ContributorAvatars } from '@/components/features/content/ContributorAvatars';
import { render, screen, waitFor } from './test-utils';

const name = 'Chan Siu Ming';

const renderName = () => {
  render(<ContributorAvatars contributors={[{ name }]} />);
  return screen.getByRole('button', { name });
};

// jsdom never loads pictures, and an avatar shows its picture only once it has loaded
const loadPictures = () => {
  const setSrc = vi
    .spyOn(HTMLImageElement.prototype, 'src', 'set')
    .mockImplementation(function (this: HTMLImageElement) {
      setTimeout(() => this.dispatchEvent(new Event('load')));
    });
  onTestFinished(() => setSrc.mockRestore());
};

describe('a contributor with a known GitHub account', () => {
  it('should be a link to the profile', () => {
    render(<ContributorAvatars contributors={[{ login: 'alice' }]} />);

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      'https://github.com/alice',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should show the profile picture', async () => {
    loadPictures();
    render(<ContributorAvatars contributors={[{ login: 'alice' }]} />);

    const picture = await screen.findByRole('img', { name: 'alice' });
    expect(picture).toHaveAttribute(
      'src',
      'https://github.com/alice.png?size=32',
    );
  });
});

describe('any other contributor', () => {
  it('should not be a link', () => {
    renderName();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it.each([
    ['Alice', 'A'],
    ['bob', 'B'],
    ['陳大文', '陳'],
    ['👩‍🚀 Sam', '👩‍🚀'],
  ])('should show the first character of "%s"', (name, character) => {
    render(<ContributorAvatars contributors={[{ name }]} />);
    expect(screen.getByRole('button', { name })).toHaveTextContent(
      new RegExp(`^${character}$`),
    );
  });

  it('should show the name on hover', async () => {
    const user = userEvent.setup();
    await user.hover(renderName());
    expect(await screen.findByRole('dialog', { name })).toBeVisible();
  });

  it('should show the name when pressed', async () => {
    const user = userEvent.setup();
    await user.click(renderName());
    expect(await screen.findByRole('dialog', { name })).toBeVisible();
  });

  it('should show the name by keyboard and return the focus', async () => {
    const user = userEvent.setup();
    const button = renderName();

    await user.tab();
    expect(button).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(await screen.findByRole('dialog', { name })).toBeVisible();

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(button).toHaveFocus();
    });
  });
});

it('should keep the order and show people with the same name separately', () => {
  const { container } = render(
    <ContributorAvatars
      contributors={[{ name }, { login: 'alice' }, { name }]}
    />,
  );

  expect(
    [...container.querySelectorAll('a, button')].map(({ tagName }) => tagName),
  ).toEqual(['BUTTON', 'A', 'BUTTON']);
});
