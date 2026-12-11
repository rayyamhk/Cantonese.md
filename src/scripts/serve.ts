import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

type Options = {
  directory?: string;
  port?: number;
};

const contentTypes: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};

// The file in the directory, or undefined when there is none
const findFile = (directory: string, encodedPath: string) => {
  try {
    const file = path.join(directory, decodeURIComponent(encodedPath));
    const isInside = file.startsWith(directory + path.sep);
    return isInside && fs.statSync(file).isFile() ? file : undefined;
  } catch {
    return undefined; // Missing, or not a path at all
  }
};

// Where each address in the _redirects file sends the reader. Cloudflare
// reads it as "from to status"; this site uses only 302.
const readRedirects = (directory: string) => {
  const file = findFile(directory, '/_redirects');
  const lines = file ? fs.readFileSync(file, 'utf8').split('\n') : [];

  return new Map(
    lines
      .map((line) => line.trim().split(/\s+/))
      .filter(([from, to]) => from && to && !from.startsWith('#'))
      .map(([from, to]) => [from!, to!]),
  );
};

// Answers addresses like Cloudflare Pages does, except for its headers
export const createSiteServer = (directory: string) =>
  http.createServer((request, response) => {
    const { pathname, search } = new URL(`http://localhost${request.url}`);

    const send = (status: number, file = '') => {
      const type = contentTypes[path.extname(file)];
      response.writeHead(status, type ? { 'Content-Type': type } : {});
      response.end(file && fs.readFileSync(file));
    };

    const pagePath = pathname
      .replace(/\.html$/, '')
      .replace(/\/index$/, '/')
      .replace(/(.)\/$/, '$1');
    const page = findFile(
      directory,
      pagePath === '/' ? '/index.html' : `${pagePath}.html`,
    );
    const file = page ?? findFile(directory, pathname);
    // Followed before any file, as Cloudflare does
    const redirect = readRedirects(directory).get(pathname);

    if (redirect) {
      response.writeHead(302, { Location: redirect }).end();
    } else if (page && pagePath !== pathname) {
      response.writeHead(308, { Location: pagePath + search }).end();
    } else if (file) {
      send(200, file);
    } else {
      send(404, findFile(directory, '/404.html'));
    }
  });

export const main = ({
  directory = path.join(process.cwd(), 'out'),
  port = Number(process.env['PORT'] ?? 4000),
}: Options = {}) => {
  if (!findFile(directory, '/index.html')) {
    console.error('❌ There is no built site in out/. Run `pnpm build` first.');
    return 1;
  }

  createSiteServer(directory).listen(port, 'localhost', () => {
    console.log(`✅ The built site is at http://localhost:${port}`);
  });

  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
