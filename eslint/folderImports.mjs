// Which folders of src may import which, as docs/style-guide.md says

import { readdirSync } from 'node:fs';

// What several features share imports no feature, so that the features depend
// on it and never the other way round. Its tests too, as they test it alone.
const features = {
  regex: '^(@/|(\\.\\./)+)features/',
  message:
    'Code that several features share imports no feature, as docs/style-guide.md says.',
};

// What helps the tests, so that none of it reaches the site
const testing = {
  regex: '^(@/|(\\.\\./)+)testing(/|$)',
  message: 'Only tests use what helps them test.',
};

// The scripts run in Node.js, outside the site, and only use each other
const scripts = {
  regex: '^(@/|(\\.\\./)+)scripts(/|$)',
  message: 'Only the scripts import a script.',
};

// For no-restricted-imports. The server-only rule uses its TypeScript version,
// and a second setting of the same rule would replace the first: a later entry
// here gives all the patterns of the files it matches.
const only = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

const tests = (folders) =>
  folders.map((folder) => `${folder}/**/*.test.{ts,tsx}`);

const shared = ['src/components', 'src/lib'];

// The jyutping family imports one way, as ADR 0004 says: the products import
// `games` and `jyutping`, `games` imports `jyutping`, and `jyutping` imports
// no other feature. A feature may import itself.
const products = [
  'jyutpingPractice',
  'jyutpingConverter',
  'jyutpingLadder',
  'jyutdle',
];
const family = ['games', 'jyutping', ...products];

// Every feature, as a relative path from inside one names another by its
// folder alone (`../../games/...`)
const allFeatures = readdirSync(new URL('../src/features', import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name);

// The features a family member may import. The shared ones import no feature
// else at all; a product only keeps clear of the rest of the family.
const familyRules = [
  {
    feature: 'jyutping',
    allowed: [],
    forbidden: allFeatures,
    message:
      'The shared Jyutping code imports no other feature, as ADR 0004 says.',
  },
  {
    feature: 'games',
    allowed: ['jyutping'],
    forbidden: allFeatures,
    message: 'What the games share imports only jyutping, as ADR 0004 says.',
  },
  ...products.map((feature) => ({
    feature,
    allowed: ['games', 'jyutping'],
    forbidden: family,
    message:
      'A Jyutping product imports only games and jyutping, as ADR 0004 says.',
  })),
];

const familyImports = familyRules.flatMap(
  ({ feature, allowed, forbidden, message }) => {
    const kept = [feature, ...allowed].join('|');
    // The names of the features not allowed: any but the kept ones, or the
    // family but the kept ones
    const names = `(?!(${kept})(/|$))(${forbidden.join('|')})(/|$)`;
    // Through the features folder, or straight to a sibling feature's folder
    const pattern = {
      regex: `^((@/|(\\.\\./)+)features/|(\\.\\./)+)${names}`,
      message,
    };
    return [
      {
        files: [`src/features/${feature}/**`],
        rules: only(testing, scripts, pattern),
      },
      {
        files: tests([`src/features/${feature}`]),
        rules: only(scripts, pattern),
      },
    ];
  },
);

export const folderImports = [
  { files: ['src/**/*.{ts,tsx}'], rules: only(testing, scripts) },
  { files: [...tests(['src']), 'src/testing/**'], rules: only(scripts) },
  { files: ['src/scripts/**'], rules: only(testing) },
  {
    files: tests(['src/scripts']),
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: shared.map((folder) => `${folder}/**`),
    rules: only(features, testing, scripts),
  },
  { files: tests(shared), rules: only(features, scripts) },
  // These come last: they repeat the patterns the same files already get
  ...familyImports,
];
