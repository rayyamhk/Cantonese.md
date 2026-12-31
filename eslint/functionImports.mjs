// What a Cloudflare Pages Function uses imports only relative paths, as
// docs/style-guide.md says. Wrangler bundles it where none of the site's
// packages are installed, so an import of one would only fail the deploy.

import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Every relative path that a file imports or re-exports, but for its types,
// which are not bundled
const findRelativeImports = (file, code) => {
  const sources = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) {
      sources.push(node.moduleSpecifier);
    } else if (ts.isExportDeclaration(node) && !node.isTypeOnly) {
      sources.push(node.moduleSpecifier);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword
    ) {
      sources.push(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, code, ts.ScriptTarget.Latest));

  return sources
    .filter((source) => source && ts.isStringLiteralLike(source))
    .map(({ text }) => text)
    .filter((text) => text.startsWith('.'));
};

const endings = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

// The files in functions/ and all they lead to, from the root of the project.
// Found from the imports, so that no list has to be kept.
export const findFunctionFiles = (root) => {
  const found = new Set(
    fs
      .globSync('functions/**/*.{ts,tsx}', { cwd: root })
      .map((file) => file.replaceAll(path.sep, '/')),
  );
  // A set also goes through what is added to it on the way
  for (const file of found) {
    const code = fs.readFileSync(path.join(root, file), 'utf8');
    for (const source of findRelativeImports(file, code)) {
      const target = path.posix.join(path.posix.dirname(file), source);
      const imported = endings
        .map((ending) => target + ending)
        .find((name) =>
          fs
            .statSync(path.join(root, name), { throwIfNoEntry: false })
            ?.isFile(),
        );
      if (imported) found.add(imported);
    }
  }
  return [...found];
};

/** @type {import('eslint').Rule.RuleModule} */
export const functionImports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Import only relative paths in what a Function uses',
    },
    messages: {
      relative:
        "A Function in functions/ uses this file, and is bundled without packages, so import a relative path, not '{{source}}', as docs/style-guide.md says.",
    },
    schema: [],
  },
  create: (context) => {
    const check = ({ source, importKind, exportKind }) => {
      if (!source || importKind === 'type' || exportKind === 'type') return;
      if (String(source.value).startsWith('.')) return;
      context.report({
        node: source,
        messageId: 'relative',
        data: { source: source.value ?? context.sourceCode.getText(source) },
      });
    };
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};
