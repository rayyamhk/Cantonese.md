const ORIGIN = 'https://cantonese.md';

// The homepage in package.json. Not imported from there, because the checks of
// a deployment load this module with Node, which would need { type: 'json' }.
const REPOSITORY = 'https://github.com/rayyamhk/Cantonese.md';

export type Address = {
  /** For links and navigation within the site. */
  path: string;
  /** The single permanent public location of the page. */
  canonicalUrl: string;
  /** The canonical URL with readable Chinese, for people to paste. */
  shareUrl: string;
  /** The id of a JSON-LD node that describes the page. */
  jsonLdId: (name: string) => string;
};

// Decodes Chinese only. Escaped ASCII such as %3F (?) must stay escaped.
const decodeNonAscii = (url: string) =>
  url.replace(/(?:%[89A-F][0-9A-F])+/g, decodeURIComponent);

const createAddress = (...segments: string[]): Address => {
  const encodedSegments = segments.map(encodeURIComponent);
  const path = `/${encodedSegments.join('/')}`;
  const canonicalUrl = `${ORIGIN}${path}`;

  return {
    path,
    canonicalUrl,
    // Always the production origin, so links copied from a preview deploy stay valid.
    shareUrl: decodeNonAscii(canonicalUrl),
    jsonLdId: (name) => `${ORIGIN}/#${[...encodedSegments, name].join(':')}`,
  };
};

export const addresses = {
  home: createAddress(),
  aboutUs: createAddress('about-us'),
  contribute: createAddress('contribute'),
  jyutpingPractice: createAddress('jyutping', 'practice'),
  jyutpingConverter: createAddress('jyutping', 'converter'),
  jyutpingLadder: createAddress('jyutping', 'ladder'),
  jyutdle: createAddress('jyutping', 'jyutdle'),
  idioms: createAddress('idioms'),
  idiom: (fileName: string) => createAddress('idioms', fileName),
};

// Addresses with no page of their own, which send the reader on to one that
// has. Temporary, so that a page can come back there: see docs/adr/0003.
export const redirects = [
  // 粵拼練習 was here before it moved, and a hub of 粵拼 may come back
  { from: '/jyutping', to: addresses.jyutpingPractice.path },
];

export const staticPageAddresses = [
  addresses.home,
  addresses.aboutUs,
  addresses.contribute,
  addresses.jyutpingPractice,
  addresses.jyutpingConverter,
  addresses.jyutpingLadder,
  addresses.jyutdle,
];

// The data that the build writes for the browser to load. They are not
// pages, so they have no canonical address of their own.
const DATA_DIRECTORY = '/api';

export const dataAddresses = {
  directory: DATA_DIRECTORY,
  idiomSummaries: `${DATA_DIRECTORY}/idioms.json`,
  // Each syllable's shown character and accepted characters, from rime-cantonese under CC BY 4.0
  syllables: `${DATA_DIRECTORY}/syllables.json`,
  // The start and target 粵拼Ladder gives each day
  ladderSchedule: `${DATA_DIRECTORY}/ladder-schedule.json`,
  // The target Jyutdle gives each day
  jyutdleSchedule: `${DATA_DIRECTORY}/jyutdle-schedule.json`,
};

// Where the site leads readers on GitHub: the repository, the source of an
// entry, a new issue and the accounts of contributors.
export const githubAddresses = {
  repository: REPOSITORY,
  idiomSource: (fileName: string) =>
    `${REPOSITORY}/blob/main/src/contents/idioms/${encodeURIComponent(fileName)}.md`,
  // From a template in .github/ISSUE_TEMPLATE, filled in for the reader to
  // send or change
  newIssue: (issue: { template: string; title: string; body: string }) =>
    `${REPOSITORY}/issues/new?${new URLSearchParams(issue)}`,
  profile: (login: string) => `https://github.com/${login}`,
  profilePicture: (login: string) => `https://github.com/${login}.png?size=32`,
};

// The recorded clips of syllables, hosted apart from the site. Each is filed
// under its syllable, such as hong4.mp3.
const AUDIO_ORIGIN = 'https://cdn.cantonese.md';

export const audioAddresses = {
  clipDirectory: `${AUDIO_ORIGIN}/jyutping/`,
  clip: (syllable: string) => `${AUDIO_ORIGIN}/jyutping/${syllable}.mp3`,
};

// The pictures that link previews show, each a PNG of 1200 × 630
export const bannerImageUrl = `${ORIGIN}/assets/banner_default.png`;

export const ladderBannerImageUrl = `${ORIGIN}/assets/banner_jyutping_ladder.png`;

export const jyutdleBannerImageUrl = `${ORIGIN}/assets/banner_jyutdle.png`;

export const practiceBannerImageUrl = `${ORIGIN}/assets/banner_jyutping_practice.png`;

export const converterBannerImageUrl = `${ORIGIN}/assets/banner_jyutping_converter.png`;

export const logoImageUrl = `${ORIGIN}/assets/brand.webp`;
