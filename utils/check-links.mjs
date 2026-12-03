#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import ts from 'typescript';

import {
  awsLinks,
  getDocsLinks,
  securityLinks,
} from '../packages/nxtcm-rosa-hcp-wizard/src/constants/rawLinks.ts';

const catalog = 'packages/nxtcm-rosa-hcp-wizard/src/constants/rawLinks.ts';
const checkerFiles = ['.github/workflows/check-links.yml', 'utils/check-links.mjs', 'lychee.toml'];
const appShells = new Set(['playwright/gallery/index.html', 'e2e-app/index.html']);

function gitFiles(...args) {
  return execFileSync('git', [...args, '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
}

const catalogLinks = { ...getDocsLinks(), ...awsLinks, ...securityLinks };

function sourceLinks(file, add) {
  if (file === catalog) {
    for (const [key, url] of Object.entries(catalogLinks)) {
      add(url, `${file} (${key})`);
    }
    return;
  }
  const text = readFileSync(file, 'utf8');
  if (!/https?:\/\/|useGetDocsVersion|rawLinks/i.test(text)) return;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  function visit(node) {
    if (ts.isStringLiteralLike(node) && /^https?:\/\/\S+$/i.test(node.text)) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
      add(node.text, `${file}:${line + 1}`);
    } else if (ts.isPropertyAccessExpression(node) && Object.hasOwn(catalogLinks, node.name.text)) {
      const { line } = source.getLineAndCharacterOfPosition(node.name.getStart(source));
      add(catalogLinks[node.name.text], `${file}:${line + 1}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

function check(args, input) {
  const run = spawnSync('lychee', ['--no-progress', '--verbose', '--format', 'json', ...args], {
    input,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (run.error?.code === 'ENOENT')
    throw new Error('Install lychee 0.24.2 and put it on PATH (see CONTRIBUTING.md).');
  if (run.error) throw run.error;
  if (run.status !== 0 && run.status !== 2) {
    throw new Error(`lychee failed (${run.signal ?? run.status}): ${run.stderr || run.stdout}`);
  }
  return { report: JSON.parse(run.stdout), failed: run.status !== 0 };
}

function* entries(map) {
  for (const [file, results] of Object.entries(map)) {
    for (const result of results) yield { file, ...result };
  }
}

// lychee retries transport errors. In 0.24.2 a completed GET with a rejected
// HTTP status (including 503) returns immediately, regardless of max_retries.
async function checkExternal(urls) {
  const results = new Map();
  let batch = [...urls];
  for (let attempt = 0; batch.length; attempt++) {
    // HTML preserves punctuation and query strings that a plain-text URL extractor can trim.
    const input = batch
      .map((url) => {
        const href = url.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
        return `<a href="${href}">link</a>`;
      })
      .join('\n');
    const { report } = check(['--default-extension', 'html', '--', '-'], input);
    const retry = new Set();
    for (const [field, state] of [
      ['success_map', 'ok'],
      ['excluded_map', 'excluded'],
      ['error_map', 'broken'],
      ['timeout_map', 'broken'],
    ]) {
      for (const row of entries(report[field])) {
        const url = batch[row.span.line - 1];
        results.set(url, { ...row, state });
        const code = row.status.code;
        if (state === 'broken' && (code === 408 || code === 429 || code >= 500)) retry.add(url);
      }
    }
    for (const url of batch) {
      if (!results.has(url))
        results.set(url, {
          state: 'broken',
          status: { text: 'lychee could not parse or check this URL' },
        });
    }
    if (attempt === 2 || !retry.size) break;
    batch = [...retry];
    console.log(`Retrying ${batch.length} transient HTTP failures (retry ${attempt + 1}/2).`);
    await delay(1000 * 2 ** attempt);
  }
  return results;
}

async function describeRedirects(chain, url, verifyFragment) {
  let current = new URL(url);
  const hops = [];
  for (const hop of chain) {
    let target = new URL(hop.url);
    if (verifyFragment) {
      const response = await fetch(current, {
        redirect: 'manual',
        headers: {
          'User-Agent': current.hostname === 'docs.redhat.com' ? 'curl/8.7.1' : 'lychee/0.24.2',
        },
        signal: AbortSignal.timeout(20_000),
      });
      await response.body?.cancel();
      const location = response.headers.get('location');
      if (location === null || response.status !== hop.code)
        throw new Error(`Redirect from ${current.href} changed during fragment check`);
      target = new URL(location, current);
      if (target.href.split('#')[0] !== hop.url.split('#')[0])
        throw new Error(`Redirect destination from ${current.href} changed during fragment check`);
    }
    if (!target.href.includes('#')) target.hash = current.hash;
    hops.push(`${hop.code} → ${target.href}`);
    current = target;
  }
  const kind = chain.every(({ code }) => code === 301 || code === 308)
    ? 'permanent'
    : 'includes a temporary redirect';
  return { description: `${kind}: ${hops.join(' → ')}`, destination: current.href };
}

function displayUrl(url) {
  if (!url.startsWith('file:')) return url;
  const parsed = new URL(url);
  return relative(process.cwd(), fileURLToPath(parsed)) + parsed.hash;
}

async function main() {
  const {
    values: { since },
  } = parseArgs({ options: { since: { type: 'string' } } });
  const files = gitFiles('ls-files', '--cached', '--others', '--exclude-standard').filter((f) =>
    existsSync(f)
  );
  const docs = files.filter((f) => /\.(mdx?|html?)$/i.test(f) && !appShells.has(f));
  const changed = since && new Set(gitFiles('diff', '--name-only', `${since}...HEAD`));
  const full = !changed || checkerFiles.some((f) => changed.has(f));
  const selected = (file) => full || changed.has(file);

  const references = new Map();
  function add(url, source) {
    if (!references.has(url)) references.set(url, new Set());
    references.get(url).add(source);
  }

  const issues = [];
  const redirects = [];
  const exclusions = [];
  const notFound = new Set();
  function issue(source, url, status, hops) {
    const details = [...new Set([status.text, status.details, hops].filter(Boolean))];
    issues.push([source, displayUrl(url), ...details].join(' — '));
    if (status.code === 404) notFound.add(url);
  }

  const docPaths = docs.map((file) => file.replace(/[[\]*?]/g, '[$&]'));
  const local = check(['--offline', '--root-dir', process.cwd(), '--', ...docPaths]);
  for (const row of entries(local.report.error_map))
    issue(`${row.file}:${row.span?.line ?? 1}`, row.url, row.status);
  // Offline mode parses Markdown/HTML once, retaining the location of every external link.
  for (const row of entries(local.report.excluded_map)) {
    if (selected(row.file) && /^https?:\/\//i.test(row.url)) {
      add(row.url, `${row.file}:${row.span?.line ?? 1}`);
    }
  }
  for (const file of files.filter(selected)) {
    if (
      /^packages\/[^/]+\/src\/.*\.[cm]?[jt]sx?$/.test(file) &&
      !/(?:\/__tests__\/|\/test\/|\.(?:spec|test|fixtures?)\.)/.test(file)
    ) {
      sourceLinks(file, add);
    }
  }

  if (references.size) {
    // lychee 0.24.2 records redirects under the fragmentless request URL.
    // Check it alongside each anchor to recover the hop statuses and final URL.
    const urls = new Set(references.keys());
    for (const url of references.keys()) urls.add(url.split('#')[0]);
    const results = await checkExternal(urls);
    for (const [url, locations] of references) {
      let row = results.get(url);
      const source = [...locations].join(', ');
      const chain = row.redirects ?? results.get(url.split('#')[0])?.redirects;
      let hops = '';
      if (chain?.redirects.length) {
        const verifyFragment = row.state === 'broken' && row.status.text === 'Cannot find fragment';
        let redirect;
        try {
          redirect = await describeRedirects(chain.redirects, url, verifyFragment);
        } catch (error) {
          issue(source, url, row.status, `Could not verify redirect: ${error.message}`);
          continue;
        }
        hops = redirect.description;
        if (verifyFragment && new URL(redirect.destination).hash !== new URL(url).hash) {
          row =
            results.get(redirect.destination) ??
            (await checkExternal([redirect.destination])).get(redirect.destination);
        }
      }
      if (row.state === 'broken') {
        issue(source, url, row.status, hops);
      } else if (row.state === 'excluded') {
        exclusions.push(`${source} — ${url}`);
      } else if (hops) {
        redirects.push(`${source} — ${url} — ${hops}`);
      }
    }
  }

  const counts = `${docs.length} documents, ${references.size} external URLs, ${issues.length} failures, ${redirects.length} redirects, ${exclusions.length} excluded.`;
  const sections = [
    ['Broken links', issues],
    ['Redirects (status → destination)', redirects],
    ['Excluded', exclusions],
  ];
  console.log(counts);
  let summary = `## Documentation links\n\n${counts}\n`;
  for (const [title, rows] of sections) {
    if (!rows.length) continue;
    console.log(`\n${title}\n${rows.sort().join('\n')}`);
    // Indent as literal Markdown so PR-controlled strings are displayed as text.
    summary += `\n### ${title}\n\n${rows.map((row) => '    ' + row.replace(/[\r\n]/g, ' ')).join('\n')}\n`;
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `has404=${notFound.size > 0}\nnotFoundLength=${notFound.size}\nfailureCount=${issues.length}\n`
    );
  process.exitCode = issues.length || local.failed ? 1 : 0;
}

await main();
