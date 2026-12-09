// @vitest-environment node

// Some scripts run with Node itself, not with a bundler or Vitest: the checks of
// a deployment run that way in CI. Node needs every module they load to be
// valid for Node, such as a JSON import with { type: 'json' }.

import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { scripts } from '../../../../package.json';

const scriptsRunByNode = Object.entries(scripts).flatMap(([name, command]) => {
  const file = /^node (?:--\S+ )*(\S+\.ts)\b/.exec(command)?.[1];
  return file ? [[name, file] as const] : [];
});

describe('a script run with Node', () => {
  it('should be found in package.json', () => {
    expect(scriptsRunByNode.map(([name]) => name)).toEqual(
      expect.arrayContaining(['test:deployment', 'test:production']),
    );
  });

  // The scripts only run when Node starts them, so importing one only loads it
  it.each(scriptsRunByNode)('should load in Node: %s', (_, file) => {
    const url = pathToFileURL(file).href;

    expect(() =>
      execFileSync(
        process.execPath,
        [
          '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
          '--input-type=module',
          '--eval',
          `await import(${JSON.stringify(url)});`,
        ],
        { stdio: 'pipe' },
      ),
    ).not.toThrow();
  });
});
