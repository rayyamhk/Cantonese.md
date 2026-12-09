import { isBuiltin } from 'node:module';

// The groups of imports in docs/style-guide.md, in the order they go
const groups = [
  'Node.js built-ins',
  'external packages',
  '@/ imports',
  'relative imports',
  'side effect imports',
];
const SIDE_EFFECTS = 4;

/** @param {import('estree').ImportDeclaration} node */
const groupOf = (node) => {
  const source = String(node.source.value);

  if (node.specifiers.length === 0) return SIDE_EFFECTS;
  if (isBuiltin(source)) return 0;
  if (source.startsWith('@/')) return 2;
  if (source.startsWith('.')) return 3;
  return 1;
};

// What imports are sorted by within a group: a package without a scope before
// every package with one, then alphabetically, whatever the case of the
// letters. Characters compare by their code, the same on every computer.
const sortKeyOf = (node) => {
  const source = String(node.source.value).toLowerCase();
  return `${source.startsWith('@') ? 1 : 0}${source}`;
};
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// The imports in their groups, sorted within each. Side effects can depend on
// their order, so they keep it.
const sortImports = (imports) =>
  imports
    .map((node, index) => ({ node, index, group: groupOf(node) }))
    .toSorted(
      (a, b) =>
        a.group - b.group ||
        (a.group === SIDE_EFFECTS
          ? 0
          : compare(sortKeyOf(a.node), sortKeyOf(b.node))) ||
        a.index - b.index,
    )
    .map(({ node }) => node);

// Imports go in the groups of the style guide, and in alphabetical order of
// what they import within each group
/** @type {import('eslint').Rule.RuleModule} */
export const importGroups = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Put imports in the groups of the style guide, each sorted',
    },
    fixable: 'code',
    messages: {
      order: '{{group}} go before {{previous}}, as docs/style-guide.md says.',
      sort: "Sort '{{source}}' before '{{previous}}', as docs/style-guide.md says.",
    },
    schema: [],
  },
  create: (context) => ({
    'Program:exit': (program) => {
      const { sourceCode } = context;
      const imports = program.body.filter(
        (node) => node.type === 'ImportDeclaration',
      );
      if (imports.length === 0) return;

      const [first] = imports;
      const last = imports.at(-1);
      const range = [first.range[0], last.range[1]];

      // Only rewrites imports with nothing but space between them, since a
      // comment among them could belong to either neighbour
      const isFixable =
        sourceCode
          .getAllComments()
          .every(
            (comment) =>
              comment.range[1] <= range[0] || comment.range[0] >= range[1],
          ) &&
        imports.every(
          (node, index) =>
            index === 0 ||
            sourceCode.text
              .slice(imports[index - 1].range[1], node.range[0])
              .trim() === '',
        );
      const fix = isFixable
        ? (fixer) =>
            fixer.replaceTextRange(
              range,
              sortImports(imports)
                .map((node) => sourceCode.getText(node))
                .join('\n'),
            )
        : null;

      let latest = 0;
      let latestKey = '';
      let latestSource = '';

      imports.forEach((node) => {
        const group = groupOf(node);
        const key = sortKeyOf(node);

        if (group < latest) {
          context.report({
            node,
            messageId: 'order',
            data: {
              group: capitalize(groups[group]),
              previous: groups[latest],
            },
            fix,
          });
          return;
        }
        if (group > latest) {
          latest = group;
          latestKey = '';
        }
        if (group === SIDE_EFFECTS) return;

        if (key < latestKey) {
          context.report({
            node,
            messageId: 'sort',
            data: { source: node.source.value, previous: latestSource },
            fix,
          });
        } else {
          latestKey = key;
          latestSource = String(node.source.value);
        }
      });
    },
  }),
};
