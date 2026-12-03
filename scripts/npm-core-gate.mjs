/**
 * Release-gate helpers for @nexgraph/react vs @nexgraph/core on npm.
 *
 *   node scripts/npm-core-gate.mjs assert-range
 *     Fail if this tag releases both packages and React's core range
 *     does not include the local core version.
 *
 *   node scripts/npm-core-gate.mjs wait
 *     If this run releases core, poll until that exact version is on npm.
 *     Otherwise check that some published core version satisfies React's range.
 */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const POLL_MS = 15_000;
const TIMEOUT_MS = 5 * 60 * 1000;

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function coreRange(reactPkg) {
  const range =
    reactPkg.dependencies?.['@nexgraph/core'] ??
    reactPkg.peerDependencies?.['@nexgraph/core'];
  if (typeof range !== 'string' || range.trim() === '') {
    throw new Error(
      'packages/react/package.json does not declare @nexgraph/core in dependencies or peerDependencies.',
    );
  }
  return range.trim();
}

function runNpm(args) {
  const win = process.platform === 'win32';
  return execFileSync(win ? 'npm.cmd' : 'npm', args, {
    encoding: 'utf8',
    shell: win,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function loadSemver() {
  const require = createRequire(import.meta.url);
  const attempts = [
    () => require('semver'),
    () => require(join(runNpm(['root']).trim(), 'semver')),
    () => require(join(runNpm(['root', '-g']).trim(), 'npm', 'node_modules', 'semver')),
  ];
  for (const attempt of attempts) {
    try {
      return attempt();
    } catch {
      // try the next resolution path
    }
  }
  throw new Error('Unable to load the semver module (needed to check React’s @nexgraph/core range).');
}

function npmView(spec) {
  const result = runNpm(['view', spec, 'version', '--json']);
  return JSON.parse(result);
}

function npmViewAvailable(spec) {
  try {
    const value = npmView(spec);
    if (value == null) return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'string') return value.length > 0;
    return true;
  } catch {
    return false;
  }
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function assertRange() {
  const coreVersion = readJson(join(root, 'packages/core/package.json')).version;
  const reactPkg = readJson(join(root, 'packages/react/package.json'));
  const range = coreRange(reactPkg);
  const semver = loadSemver();
  if (!semver.satisfies(coreVersion, range, { includePrerelease: true })) {
    throw new Error(
      `This tag releases both packages, but React depends on @nexgraph/core@${range} which does not include the local core version ${coreVersion}. Update the dependency in packages/react/package.json before publishing them together.`,
    );
  }
  console.log(`React’s @nexgraph/core@${range} includes local core ${coreVersion}.`);
}

async function waitForCore({ publishingCore, coreVersion }) {
  const reactPkg = readJson(join(root, 'packages/react/package.json'));
  const range = coreRange(reactPkg);

  if (publishingCore) {
    const spec = `@nexgraph/core@${coreVersion}`;
    const deadline = Date.now() + TIMEOUT_MS;
    let attempt = 1;
    while (true) {
      if (npmViewAvailable(spec)) {
        console.log(`${spec} is available on npm.`);
        return;
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(
          `Timed out after ${TIMEOUT_MS / 1000}s waiting for ${spec} to appear on npm. React was not published.`,
        );
      }
      console.log(
        `${spec} is not on npm yet (attempt ${attempt}); retrying in ${POLL_MS / 1000}s…`,
      );
      await sleep(Math.min(POLL_MS, remaining));
      attempt += 1;
    }
  }

  const spec = `@nexgraph/core@${range}`;
  if (!npmViewAvailable(spec)) {
    throw new Error(
      `No published @nexgraph/core version satisfies React’s range ${range}. Publish a matching core version first, or update packages/react/package.json.`,
    );
  }
  console.log(`A published @nexgraph/core version satisfies ${range}.`);
}

const command = process.argv[2];

async function main() {
  if (command === 'assert-range') {
    assertRange();
    return;
  }
  if (command === 'wait') {
    const publishingCore = process.env.PUBLISHING_CORE === 'true';
    const coreVersion = process.env.CORE_VERSION;
    if (publishingCore && !coreVersion) {
      throw new Error('CORE_VERSION must be set when PUBLISHING_CORE=true.');
    }
    await waitForCore({ publishingCore, coreVersion });
    return;
  }
  throw new Error('Usage: node scripts/npm-core-gate.mjs assert-range|wait');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
