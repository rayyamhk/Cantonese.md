// Readings for the characters of an article, from to-jyutping

import type { JyutpingConverter } from '@/lib/jyutpingConverter';

// All that the readings need, so that a test can fake only that
export type ReadingsConverter = Pick<JyutpingConverter, 'getJyutpingList'>;

// Only the parts of the syntax tree that the readings touch
type TextNode = { type: 'text'; value: string };
type ElementNode = {
  type: 'element';
  tagName: string;
  properties: Record<string, unknown>;
  children: TreeNode[];
};
type TreeNode = TextNode | ElementNode | { type: 'comment' | 'doctype' };
type RootNode = { type: 'root'; children: TreeNode[] };

const chineseCharacter = /^\p{Script=Han}$/u;

// Code reads as written, not as Cantonese
const skippedTags = new Set(['code', 'pre']);

const annotate = (text: string, converter: ReadingsConverter) => {
  const nodes: TreeNode[] = [];
  let plainText = '';

  for (const [character, reading] of converter.getJyutpingList(text)) {
    if (!reading || !chineseCharacter.test(character)) {
      plainText += character;
      continue;
    }

    if (plainText) {
      nodes.push({ type: 'text', value: plainText });
      plainText = '';
    }

    // Screen readers read the article as written, without the readings
    nodes.push({
      type: 'element',
      tagName: 'ruby',
      properties: {},
      children: [
        { type: 'text', value: character },
        {
          type: 'element',
          tagName: 'rt',
          properties: { ariaHidden: 'true' },
          children: [{ type: 'text', value: reading }],
        },
      ],
    });
  }

  if (plainText) {
    nodes.push({ type: 'text', value: plainText });
  }

  return nodes;
};

const annotateChildren = (
  node: RootNode | ElementNode,
  converter: ReadingsConverter,
) => {
  node.children = node.children.flatMap((child) => {
    if (child.type === 'text') {
      return annotate(child.value, converter);
    }

    if (child.type === 'element' && !skippedTags.has(child.tagName)) {
      annotateChildren(child, converter);
    }

    return [child];
  });
};

// A rehype plugin: puts each Chinese character in <ruby> with its reading
export const rehypeJyutping =
  (converter: ReadingsConverter) => (tree: RootNode) =>
    annotateChildren(tree, converter);
