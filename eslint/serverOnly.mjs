// The modules that use Node.js, such as to read files or the Git history, and
// so only run on the server: in the build, its scripts and a page's
// getStaticProps. Each of them starts with a "// Server only" comment, and a
// test checks that this list matches those comments.
export const serverOnlyModules = [
  '@/features/home/pages/HomePageStaticProps',
  '@/features/idioms/lib/idiomEntries',
  '@/features/idioms/pages/IdiomListPageStaticProps',
  '@/features/idioms/pages/IdiomPageStaticProps',
  '@/features/idioms/lib/entries',
  '@/features/idioms/lib/entryHistory',
  '@/features/idioms/lib/idiomTemplate',
  '@/features/idioms/lib/validIdioms',
];

// Their files, which may use each other and Node.js
export const serverOnlyFiles = serverOnlyModules.map(
  (name) => `${name.replace(/^@\//, 'src/')}.{ts,tsx}`,
);

// What the browser runs may only take their types
export const serverOnlyImports = {
  paths: serverOnlyModules.map((name) => ({
    name,
    allowTypeImports: true,
    message: 'It only runs on the server. Use it in a page or a script.',
  })),
  patterns: [
    {
      regex: '^(node:|(fs|path|os|crypto|child_process)$)',
      message: 'Node.js only runs on the server. Use it in a page or a script.',
    },
  ],
};
