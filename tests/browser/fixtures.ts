import { expect, test as base, type Page } from '@playwright/test';
import { audioAddresses } from '@/lib/addresses';
import { isRecorded } from '@/lib/syllableAudio/recorded';

export { expect };

type Fixtures = {
  problems: string[];
  clips: {
    // The syllables whose clips the page asked for, in turn
    requested: string[];
    // The ones asked for that no one recorded
    unrecorded: string[];
  };
};

// A hundredth of a second of silence, which is short enough for a phrase to be
// said at once, and as a WAV file, which every browser plays
const createSilentClip = () => {
  const samples = 80;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); // The size of the format
  header.writeUInt16LE(1, 20); // Plain PCM
  header.writeUInt16LE(1, 22); // One channel
  header.writeUInt32LE(8000, 24); // Samples a second
  header.writeUInt32LE(8000, 28); // Bytes a second
  header.writeUInt16LE(1, 32); // Bytes a sample
  header.writeUInt16LE(8, 34); // Bits a sample
  header.write('data', 36);
  header.writeUInt32LE(samples, 40);
  return Buffer.concat([header, Buffer.alloc(samples, 128)]);
};

export const test = base.extend<Fixtures>({
  // Other sites are never asked for anything, so the tests do not depend on them
  page: async ({ page, baseURL }, provide) => {
    await page.route(
      (url) => url.origin !== baseURL,
      (route) =>
        route.fulfill({ contentType: 'image/svg+xml', body: '<svg/>' }),
    );
    await provide(page);
  },

  // The clips of syllables, which the CDN hosts. A clip that someone recorded
  // is answered with silence, and one that no one did is not found, as on the
  // CDN, so that a test fails when the page asks for a clip that does not
  // exist. Every test has it, so that none can miss its audio failing.
  clips: [
    async ({ page }, provide) => {
      const silence = createSilentClip();
      const clips: Fixtures['clips'] = { requested: [], unrecorded: [] };

      await page.route(
        (url) => url.href.startsWith(audioAddresses.clipDirectory),
        (route) => {
          const { href } = new URL(route.request().url());
          const syllable = href
            .slice(audioAddresses.clipDirectory.length)
            .replace(/\.mp3$/, '');
          clips.requested.push(syllable);
          if (isRecorded(syllable)) {
            return route.fulfill({ contentType: 'audio/wav', body: silence });
          }
          clips.unrecorded.push(syllable);
          return route.fulfill({ status: 404 });
        },
      );
      await provide(clips);

      expect(clips.unrecorded, 'Clips asked for that are not recorded').toEqual(
        [],
      );
    },
    { auto: true },
  ],

  // Everything that goes wrong on the page, from the moment it opens
  problems: async ({ page }, provide) => {
    const problems: string[] = [];

    page.on('pageerror', ({ message }) => problems.push(message));
    page.on('console', (message) => {
      if (message.type() === 'error') {
        problems.push(`${message.text()} ${message.location().url}`);
      }
    });

    await provide(problems);
  },
});

// React marks every element that it takes over, and runs its effects afterwards
export const waitForReact = async (page: Page, check = expect) => {
  await check
    .poll(() =>
      page.locator('h1').evaluateAll((all) => all.flatMap(Object.keys)),
    )
    .toContainEqual(expect.stringMatching(/^__react/));
  await page.evaluate(
    () => new Promise((resolve) => requestIdleCallback(resolve)),
  );
};
