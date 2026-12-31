// Runs with Node alone, so that CI can run it without installing anything:
// import only Node.js and relative paths, as Node knows no @/ alias.
// Requests cantonese.md, so run it only after the second purge: see docs/deployment.md.

import { addresses, dataAddresses } from '../lib/addresses.ts';

type Options = {
  args?: string[]; // The deployment, and optionally another production address
  attempts?: number;
  delay?: number; // Between attempts, in milliseconds
  timeout?: number; // For each request, in milliseconds
};

// Why a page could not be read
type Failure = { reason: string };

const getText = async (
  url: URL,
  timeout: number,
): Promise<{ text: string } | Failure> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    return response.ok
      ? { text: await response.text() }
      : { reason: `status ${response.status}` };
  } catch (error) {
    // Such as a timeout, or a connection that was refused
    const { message, cause } = error as Error & { cause?: { code?: string } };
    return { reason: cause?.code ? `${message}, ${cause.code}` : message };
  }
};

const readBuildId = async (
  url: URL,
  timeout: number,
): Promise<{ buildId: string } | Failure> => {
  const result = await getText(url, timeout);
  if (!('text' in result)) return result;

  const buildId = result.text.match(/"buildId":"([^"]+)"/)?.[1];
  return buildId ? { buildId } : { reason: 'no build id' };
};

const parseEntries = (json: string) => {
  try {
    return JSON.parse(json) as { fileName: string }[];
  } catch {
    return [];
  }
};

// The build id of the deployment, and the pages to compare
const readDeployment = async (origin: string, timeout: number) => {
  const [home, json] = await Promise.all([
    readBuildId(new URL(addresses.home.path, origin), timeout),
    getText(new URL(dataAddresses.idiomSummaries, origin), timeout),
  ]);

  const [entry] = 'text' in json ? parseEntries(json.text) : [];
  if (!('buildId' in home) || !entry) return undefined;

  const paths = [
    addresses.home.path,
    addresses.idioms.path,
    addresses.idiom(entry.fileName).path,
  ];
  return { buildId: home.buildId, paths };
};

const isWebAddress = (address: string) =>
  URL.canParse(address) && /^https?:$/.test(new URL(address).protocol);

export const main = async ({
  args = process.argv.slice(2),
  attempts = 6,
  delay = 10_000,
  timeout = 10_000,
}: Options = {}) => {
  const [address = '', production = 'https://cantonese.md'] = args;

  if (
    !isWebAddress(address) ||
    /(^|\.)cantonese\.md\.?$/.test(new URL(address).hostname)
  ) {
    console.error(
      '❌ Give the address of the deployment, such as https://abc123.cantonese-md-58z.pages.dev',
    );
    return 1;
  }

  if (!isWebAddress(production)) {
    console.error('❌ Give a production address such as https://cantonese.md');
    return 1;
  }

  const { origin } = new URL(address);
  const deployment = await readDeployment(origin, timeout);

  if (!deployment) {
    console.error(`❌ Could not read the deployment at ${origin}`);
    return 1;
  }

  const { buildId, paths } = deployment;

  // Some Cloudflare servers can take a moment to serve the new version
  for (let attempt = 1; ; attempt++) {
    const results = await Promise.all(
      paths.map(async (path) => ({
        path: decodeURI(path),
        ...(await readBuildId(new URL(path, production), timeout)),
      })),
    );

    const old = results.flatMap((result) =>
      'buildId' in result && result.buildId !== buildId
        ? `${result.path}: serves build ${result.buildId} instead of ${buildId}`
        : [],
    );
    const unchecked = results.flatMap((result) =>
      'reason' in result
        ? `${result.path}: could not check (${result.reason})`
        : [],
    );

    if (old.length === 0 && unchecked.length === 0) {
      console.log(`✅ ${production} serves build ${buildId}`);
      return 0;
    }

    if (attempt === attempts) {
      if (old.length > 0) {
        console.error(`❌ ${production} still serves an old version:`);
        old.forEach((problem) => console.error(`   ${problem}`));
      }
      if (unchecked.length > 0) {
        console.error(`❌ Could not check every page of ${production}:`);
        unchecked.forEach((problem) => console.error(`   ${problem}`));
      }
      return 1;
    }

    console.log(
      `⏳ Not as expected yet, trying again (${attempt}/${attempts})`,
    );
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
};

if (import.meta.main) {
  process.exitCode = await main();
}
