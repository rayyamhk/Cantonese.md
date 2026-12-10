import { expect, test } from './fixtures';
import {
  getEntryPath,
  getTerms,
  idiom,
  type Idiom,
  idioms,
  open,
} from './helpers';

test.describe('suggestions', () => {
  test('should be replaced when shuffled, without the current entry', async ({
    page,
  }) => {
    await open(page, getEntryPath(idiom.term));
    const terms = await getTerms(page);

    // Leaves one too few, so that the current entry would certainly be among them
    const others = idioms
      .map(({ term }) => term)
      .filter((term) => term !== idiom.term && !terms.includes(term))
      .slice(1, terms.length);

    await page.route('**/api/idioms.json', async (route) => {
      const response = await route.fetch();
      const entries = (await response.json()) as Idiom[];
      const json = entries.filter(({ term }) =>
        [idiom.term, ...others].includes(term),
      );
      await route.fulfill({ response, json });
    });

    await page.getByRole('button', { name: '換一批' }).click();
    await expect
      .poll(async () => (await getTerms(page)).sort())
      .toEqual(others.sort());
  });
});
