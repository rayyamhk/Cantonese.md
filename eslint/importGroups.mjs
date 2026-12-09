import { isBuiltin } from 'node:module';

// The groups of imports in docs/style-guide.md, in the order they go
const groups = [
  'Node.js built-ins',
  'external packages',
  '@/ imports',
  'relative imports',
  'side effect imports',
];

/** @param {import('estree').ImportDeclaration} node */
const groupOf = (node) => {
  const source = String(node.source.value);

  if (node.specifiers.length === 0) return 4;
  if (isBuiltin(source)) return 0;
  if (source.startsWith('@/')) return 2;
  if (source.startsWith('.')) return 3;
  return 1;
};

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Imports go in the groups of the style guide. Within a group, any order.
/** @type {import('eslint').Rule.RuleModule} */
export const importGroups = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Put imports in the groups of the style guide' },
    messages: {
      order: '{{group}} go before {{previous}}, as docs/style-guide.md says.',
    },
    schema: [],
  },
  create: (context) => {
    let latest = 0;

    return {
      ImportDeclaration: (node) => {
        const group = groupOf(node);

        if (group < latest) {
          context.report({
            node,
            messageId: 'order',
            data: {
              group: capitalize(groups[group]),
              previous: groups[latest],
            },
          });
        }
        latest = Math.max(latest, group);
      },
    };
  },
};
