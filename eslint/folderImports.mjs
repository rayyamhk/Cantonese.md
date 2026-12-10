// Which folders of src may import which, as docs/style-guide.md says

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
];
