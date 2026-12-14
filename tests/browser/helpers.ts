// What the tests of what a reader does share. Each test runs with what a
// reader has: a mouse and a keyboard, or a touch screen.

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { Locator, Page } from '@playwright/test';
import { addresses } from '@/lib/addresses';
import { expect, waitForReact } from './fixtures';

export type Idiom = {
  term: string;
  termJyutping: string;
  answer: string;
  answerJyutping: string;
  explanation: string;
  content: string;
};

const directory = 'src/contents/idioms';

export const idioms = fs
  .readdirSync(directory)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const { data, content } = matter.read(path.join(directory, file));
    return { ...data, content } as Idiom;
  });

export const [idiom] = idioms as [Idiom, ...Idiom[]];

export const listPath = addresses.idioms.path;

export const getEntryPath = (term: string) => addresses.idiom(term).path;

export const open = async (page: Page, path: string) => {
  await page.goto(path);
  await waitForReact(page);
};

// As if the reader had been before, so that no dialog that opens by itself on a
// first visit covers the page: 玩法 of the Jyutping ladder, and the warm-up
// offered in the Jyutping practice
export const skipFirstVisits = (page: Page) =>
  page.addInitScript(() => {
    localStorage.setItem('jyutping-ladder:instructions-seen', '1');
    localStorage.setItem('jyutping-wordle:instructions-seen', '1');
    localStorage.setItem('jyutping-practice:warm-up-offered', '1');
  });

// Keyframe animations, and transitions of position or size. Buttons fade their
// colours too, which reduce motion allows.
export const countMovements = (locator: Locator) =>
  locator.evaluate(
    (element) =>
      element
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            !(animation instanceof CSSTransition) ||
            /^(transform|translate|scale|rotate|width|height|top|left)$/.test(
              animation.transitionProperty,
            ),
        ).length,
  );

export const expectEntryPage = async (page: Page, term: string) => {
  await expect(page).toHaveURL(getEntryPath(term));
  await expect(
    page.getByRole('heading', { level: 1, name: term }),
  ).toBeVisible();
};

export const getCards = (page: Page) =>
  page.getByRole('button', { name: /^歇後語咭片/ });

export const getTerms = (page: Page) =>
  getCards(page).evaluateAll((cards) =>
    cards.map((card) => card.ariaLabel!.replace('歇後語咭片: ', '')),
  );

// Playwright itself refuses to press a disabled button, whatever CSS does
export const isPressable = (button: Locator) =>
  button.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { x, y, width, height } = element.getBoundingClientRect();
    const top = document.elementFromPoint(x + width / 2, y + height / 2);
    return element.contains(top);
  });
