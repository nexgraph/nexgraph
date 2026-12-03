/**
 * Generate per-package release notes (MUI-style) from git history.
 *
 *   node scripts/release-notes.mjs v0.1.4
 *     Print notes for one tag (from the previous v*.*.* tag, or the
 *     start of the repository).
 *
 *   node scripts/release-notes.mjs --changelog
 *     Write CHANGELOG.md for every v*.*.* tag, newest first.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHANGELOG_PATH = join(root, 'CHANGELOG.md');
const TAG_RE = /^v\d+\.\d+\.\d+$/;
const CONV_RE =
  /^(feat|fix|docs|chore|ci|test|refactor|build|style|perf|revert)(?:\(([^)]+)\))?(!)?:\s*(.+)$/i;
const PR_RE = /(?:^|\s)\(#(\d+)\)\s*$/;
const RELEASE_COMMIT_RE = /^chore\s*\(\s*release\s*\)\s*(?:!)?\s*:/i;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const SECTIONS = [
  { id: 'core', heading: '### `@nexgraph/core`', always: true },
  { id: 'react', heading: '### `@nexgraph/react`', always: true },
  { id: 'docs', heading: '### Docs', always: false },
  { id: 'demo', heading: '### Demo', always: false },
  { id: 'infra', heading: '### Infra', always: false },
];

function git(args) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).replace(/\n$/, '');
}

function repoWebUrl() {
  let raw = '';
  try {
    raw = git(['remote', 'get-url', 'origin']);
  } catch {
    raw = 'https://github.com/nexgraph/nexgraph.git';
  }
  let url = raw.trim().replace(/\.git$/, '');
  const ssh = url.match(/^git@([^:]+):(.+)$/);
  if (ssh) return `https://${ssh[1]}/${ssh[2]}`;
  return url.replace(/^git\+/, '');
}

function listTags() {
  const out = git(['tag', '--list', 'v*', '--sort=version:refname']);
  return out
    .split('\n')
    .map((line) => line.trim())
    .filter((tag) => TAG_RE.test(tag));
}

function previousTag(tag, tags) {
  const index = tags.indexOf(tag);
  if (index <= 0) return null;
  return tags[index - 1];
}

function packageVersionAt(tag, pkg) {
  try {
    const raw = git(['show', `${tag}:packages/${pkg}/package.json`]);
    const version = JSON.parse(raw).version;
    return typeof version === 'string' ? version : null;
  } catch {
    return null;
  }
}

function publishedPackages(tag, prev) {
  const names = [
    ['core', '@nexgraph/core'],
    ['react', '@nexgraph/react'],
  ];
  const published = [];
  for (const [dir, name] of names) {
    const version = packageVersionAt(tag, dir);
    if (!version) continue;
    const previous = prev ? packageVersionAt(prev, dir) : null;
    if (previous !== version) published.push(`${name}@${version}`);
  }
  return published;
}

function formatDate(iso) {
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso.trim();
  return `${MONTHS[Number(match[2]) - 1]} ${Number(match[3])}, ${match[1]}`;
}

function tagDate(tag) {
  return formatDate(git(['log', '-1', '--format=%ci', tag]));
}

function truncateAtWord(text, max) {
  if (text.length <= max) return text;
  const slice = text.slice(0, max - 1);
  const space = slice.lastIndexOf(' ');
  const cut = space >= max * 0.6 ? slice.slice(0, space) : slice;
  return `${cut.trimEnd()}...`;
}

function humanize(subject) {
  let text = subject.trim();
  const conventional = text.match(CONV_RE);
  if (conventional) {
    text = conventional[4].trim();
  } else {
    const sentences = text.split(/(?<=\.)\s+/).filter(Boolean);
    if (sentences.length === 0) {
      text = truncateAtWord(text, 220);
    } else if (sentences[0].length <= 220) {
      text = sentences[0];
      if (sentences[1] && `${text} ${sentences[1]}`.length <= 220) {
        text = `${text} ${sentences[1]}`;
      }
    } else {
      text = truncateAtWord(sentences[0], 220);
    }
  }
  let pr = null;
  const prMatch = text.match(PR_RE);
  if (prMatch) {
    pr = prMatch[1];
    text = text.slice(0, prMatch.index).trim();
  }
  text = text.replace(/\.+$/, '');
  if (text) text = text.charAt(0).toUpperCase() + text.slice(1);
  return { text, pr };
}

function classifyPath(path) {
  const file = path.replaceAll('\\', '/');
  if (file.startsWith('packages/core/')) return 'core';
  if (file.startsWith('packages/react/')) return 'react';
  if (
    file.startsWith('packages/demo-kit/') ||
    file.startsWith('packages/demo/') ||
    file.startsWith('packages/react-demo/') ||
    file.startsWith('apps/')
  ) {
    return 'demo';
  }
  if (file.startsWith('.github/') || file.startsWith('scripts/'))
    return 'infra';
  if (
    file === 'README.md' ||
    file === 'LICENSE' ||
    file.startsWith('docs/') ||
    file.startsWith('docs-local/') ||
    /(\/(?:README|USAGE|GUIDELINES|CONTRIBUTING|LICENSE)(?:\.[A-Za-z0-9]+)?|\.(?:md|txt))$/.test(
      file,
    )
  ) {
    if (
      file.startsWith('packages/core/') ||
      file.startsWith('packages/react/')
    ) {
      return file.startsWith('packages/core/') ? 'core' : 'react';
    }
    return 'docs';
  }
  return 'infra';
}

function sectionsForFiles(files) {
  const sections = new Set(files.map(classifyPath));
  if (sections.size === 0) sections.add('infra');
  if (sections.has('infra')) {
    const hasPrimary = ['core', 'react', 'docs', 'demo'].some((id) =>
      sections.has(id),
    );
    const hasWorkflowOrScripts = files.some((file) => {
      const path = file.replaceAll('\\', '/');
      return path.startsWith('.github/') || path.startsWith('scripts/');
    });
    if (hasPrimary && !hasWorkflowOrScripts) sections.delete('infra');
  }
  return sections;
}

function isReleaseCommit(subject) {
  return RELEASE_COMMIT_RE.test(subject.trim());
}

function commitFiles(sha) {
  const out = git([
    'diff-tree',
    '--no-commit-id',
    '--name-only',
    '-r',
    '--root',
    sha,
  ]);
  return out ? out.split('\n').filter(Boolean) : [];
}

function parsePrFromBody(body) {
  if (!body) return null;
  const match = body.match(/\(#(\d+)\)|Merge pull request #(\d+)/);
  return match ? match[1] || match[2] : null;
}

function rangeCommits(prev, tag) {
  const args = prev
    ? ['log', '--format=%H', `${prev}..${tag}`]
    : ['log', '--format=%H', tag];
  const out = git(args);
  return out ? out.split('\n').filter(Boolean) : [];
}

function loadCommit(sha, repoUrl) {
  const raw = git(['log', '-1', '--format=%s%x00%b', sha]);
  const [subject, body = ''] = raw.split('\0');
  if (isReleaseCommit(subject)) return null;
  const { text, pr: prFromSubject } = humanize(subject);
  if (!text) return null;
  const pr = prFromSubject ?? parsePrFromBody(body);
  const short = git(['rev-parse', '--short', sha]);
  const files = commitFiles(sha);
  const sections = sectionsForFiles(files);
  const commitUrl = `${repoUrl}/commit/${sha}`;
  let line = `- ${text} ([${short}](${commitUrl}))`;
  if (pr)
    line = `- ${text} ([${short}](${commitUrl}), [#${pr}](${repoUrl}/pull/${pr}))`;
  return { sections, line };
}

function publishedSentence(published) {
  if (published.length === 0)
    return 'No packages were published in this release.';
  if (published.length === 1) return `Published \`${published[0]}\`.`;
  if (published.length === 2) {
    return `Published \`${published[0]}\` and \`${published[1]}\`.`;
  }
  const head = published
    .slice(0, -1)
    .map((item) => `\`${item}\``)
    .join(', ');
  return `Published ${head}, and \`${published.at(-1)}\`.`;
}

function compareLine(repoUrl, prev, tag) {
  if (prev) return `**Full Changelog**: ${repoUrl}/compare/${prev}...${tag}`;
  return `**Full Changelog**: ${repoUrl}/commits/${tag}`;
}

function notesForTag(tag, tags, repoUrl) {
  if (!tags.includes(tag)) {
    throw new Error(`Tag ${tag} was not found. Fetch tags and try again.`);
  }
  const prev = previousTag(tag, tags);
  const published = publishedPackages(tag, prev);
  const grouped = Object.fromEntries(
    SECTIONS.map((section) => [section.id, []]),
  );
  for (const sha of rangeCommits(prev, tag)) {
    const commit = loadCommit(sha, repoUrl);
    if (!commit) continue;
    for (const section of commit.sections) {
      grouped[section]?.push(commit.line);
    }
  }

  const lines = [
    `## ${tag}`,
    '',
    `_${tagDate(tag)}_`,
    '',
    publishedSentence(published),
    '',
  ];

  for (const section of SECTIONS) {
    const bullets = grouped[section.id];
    if (bullets.length === 0 && !section.always) continue;
    lines.push(section.heading, '');
    if (bullets.length === 0) lines.push('_No changes._', '');
    else lines.push(...bullets, '');
  }

  lines.push(compareLine(repoUrl, prev, tag), '');
  return lines.join('\n');
}

function changelogForTags(tags, repoUrl) {
  const header = [
    '# Changelog',
    '',
    'Per-package notes for `@nexgraph/core` and `@nexgraph/react`.',
    'Regenerate with `npm run changelog`.',
    '',
  ];
  const body = [...tags]
    .reverse()
    .map((tag) => notesForTag(tag, tags, repoUrl).trimEnd())
    .join('\n\n');
  return `${header.join('\n')}${body}\n`;
}

function printHelp() {
  console.log(`Usage:
  node scripts/release-notes.mjs <tag>
  node scripts/release-notes.mjs --changelog`);
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h') || args.length === 0) {
    printHelp();
    if (args.length === 0) process.exitCode = 1;
    return;
  }

  const tags = listTags();
  const repoUrl = repoWebUrl();
  if (args[0] === '--changelog') {
    writeFileSync(CHANGELOG_PATH, changelogForTags(tags, repoUrl), 'utf8');
    console.log(`Wrote ${CHANGELOG_PATH}`);
    return;
  }

  const tag = args[0].replace(/^refs\/tags\//, '');
  if (!TAG_RE.test(tag)) {
    throw new Error(`Expected a vX.Y.Z tag, got: ${tag}`);
  }
  process.stdout.write(notesForTag(tag, tags, repoUrl));
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
