#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

const TRIAGE_HINTS = {
  timeout: 'CI resource pressure or slow async mock — check if tests pass locally',
  locator: 'selector changed — check recent markup changes in the affected component',
  network: 'mock or fetch issue — verify test fixtures and network intercepts',
  assertion: 'expected value mismatch — review the assertion and recent logic changes',
  'visual-regression': 'screenshot diff — check if a visual change was intentional',
  unknown: 'no clear pattern — check the full error in the HTML report artifact',
};

const COMMENT_MARKER = '<!-- ct-triage-comment';

const MAX_SUMMARY_BYTES = 5_000_000;
const MAX_SCANNED_TESTS = 20_000;
const MAX_TESTS = 1_000;
const MAX_FAILURE_MESSAGE_LENGTH = 8_000;
const MAX_REPORTED_COUNT = 1_000_000;
const MAX_REPORTS = 20;
const MAX_LISTED_FAILED = 15;
const MAX_LISTED_FLAKY = 10;
const MAX_GROUPS = 6;
const EXPAND_THRESHOLD = 5;
const MAX_COMMENT_LENGTH = 60_000;

const SUMMARY_RELATIVE_PATH = path.join('test-results', 'playwright-ct-summary.json');
const REPORT_NAME_PATTERN = /^playwright-ct-report-react-(\d{1,3})-([a-z]{1,20})$/;
const BROWSER_ORDER = ['chromium', 'firefox', 'webkit'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ALLOWED_FAILURE_CATEGORIES = new Set([
  'timeout',
  'locator',
  'network',
  'assertion',
  'visual-regression',
  'unknown',
]);

function readValue(argv, index, arg) {
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) {
    throw new Error(`Missing value for ${arg}`);
  }
  return value;
}

function parseArgs(argv) {
  const parsed = { reportsDir: 'ct-reports' };

  for (let index = 2; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--reports-dir') {
      parsed.reportsDir = readValue(argv, index, arg);
      index += 1;
    } else if (arg === '--artifacts-json') {
      parsed.artifactsJson = readValue(argv, index, arg);
      index += 1;
    } else if (arg === '--repo') {
      const value = readValue(argv, index, arg);
      if (!/^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/.test(value)) {
        throw new Error('--repo must be in owner/name format');
      }
      parsed.repo = value;
      index += 1;
    } else if (arg === '--run-id') {
      const value = readValue(argv, index, arg);
      if (!/^\d{1,20}$/.test(value)) {
        throw new Error('--run-id must be numeric');
      }
      parsed.runId = value;
      index += 1;
    } else if (arg === '--sha') {
      const value = readValue(argv, index, arg);
      if (!/^[0-9a-f]{7,40}$/i.test(value)) {
        throw new Error('--sha must be a hex commit SHA');
      }
      parsed.sha = value.toLowerCase();
      index += 1;
    } else if (arg === '--expected-runs') {
      parsed.expectedRuns = readValue(argv, index, arg);
      index += 1;
    }
  }

  return parsed;
}

function asNonNegativeInt(value, fallback = 0) {
  if (!Number.isSafeInteger(value) || value < 0) {
    return fallback;
  }
  return Math.min(value, MAX_REPORTED_COUNT);
}

function safeInline(value, maxLength = 250) {
  if (typeof value !== 'string') {
    return '';
  }
  const normalized = value.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  const mentionSafe = normalized.replace(/@/g, '@\u200b');
  const htmlEscaped = mentionSafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  const escaped = htmlEscaped.replace(/([\\`*_[\](){}#+\-!.>|~])/g, '\\$1');
  return escaped.length > maxLength ? `${escaped.slice(0, maxLength)}…` : escaped;
}

function normalizeFailureCategory(value) {
  if (typeof value !== 'string') {
    return 'unknown';
  }
  return ALLOWED_FAILURE_CATEGORIES.has(value) ? value : 'unknown';
}

function normalizeSummary(summary) {
  if (!summary || typeof summary !== 'object') {
    return null;
  }

  // A run that crashed before Playwright wrote its results gets an empty fallback summary.
  if (summary.reporterOutputFound === false) {
    return null;
  }

  const totalsRaw = summary.totals && typeof summary.totals === 'object' ? summary.totals : null;
  if (!totalsRaw || !Number.isSafeInteger(totalsRaw.total) || totalsRaw.total <= 0) {
    return null;
  }

  const totals = {
    total: asNonNegativeInt(totalsRaw.total),
    failed: asNonNegativeInt(totalsRaw.failed),
    flaky: asNonNegativeInt(totalsRaw.flaky),
  };

  // The summary lists every test, so keep only failed and flaky records before capping.
  const testsRaw = Array.isArray(summary.tests) ? summary.tests.slice(0, MAX_SCANNED_TESTS) : [];
  const tests = testsRaw
    .filter(
      (test) =>
        test &&
        typeof test === 'object' &&
        (test.finalStatus === 'failed' || test.finalStatus === 'flaky')
    )
    .slice(0, MAX_TESTS)
    .map((test) => ({
      file: typeof test.file === 'string' ? test.file : '',
      name: typeof test.name === 'string' ? test.name : '',
      finalStatus: test.finalStatus,
      failureCategory: normalizeFailureCategory(test.failureCategory),
      failureMessage:
        typeof test.failureMessage === 'string'
          ? test.failureMessage.slice(0, MAX_FAILURE_MESSAGE_LENGTH)
          : '',
    }));

  const failedTests = tests.filter((test) => test.finalStatus === 'failed').slice(0, totals.failed);
  const flakyTests = tests.filter((test) => test.finalStatus === 'flaky').slice(0, totals.flaky);
  const complete = failedTests.length === totals.failed && flakyTests.length === totals.flaky;

  return { totals, tests: [...failedTests, ...flakyTests], complete };
}

function readSummary(summaryPath) {
  try {
    const stat = fs.statSync(summaryPath);
    if (!stat.isFile() || stat.size > MAX_SUMMARY_BYTES) {
      return null;
    }
    return normalizeSummary(JSON.parse(fs.readFileSync(summaryPath, 'utf8')));
  } catch {
    return null;
  }
}

function parseReportName(name) {
  const match = typeof name === 'string' ? REPORT_NAME_PATTERN.exec(name) : null;
  if (!match) {
    return null;
  }
  return { name, reactVersion: Number(match[1]), browser: match[2] };
}

function compareReports(left, right) {
  if (left.reactVersion !== right.reactVersion) {
    return left.reactVersion - right.reactVersion;
  }
  const leftRank = BROWSER_ORDER.indexOf(left.browser);
  const rightRank = BROWSER_ORDER.indexOf(right.browser);
  if (leftRank !== rightRank) {
    return (
      (leftRank === -1 ? BROWSER_ORDER.length : leftRank) -
      (rightRank === -1 ? BROWSER_ORDER.length : rightRank)
    );
  }
  return left.browser.localeCompare(right.browser);
}

function readArtifacts(artifactsJson) {
  const artifacts = new Map();
  if (!artifactsJson) {
    return artifacts;
  }

  let parsed;
  try {
    const stat = fs.statSync(artifactsJson);
    if (!stat.isFile() || stat.size > MAX_SUMMARY_BYTES) {
      return artifacts;
    }
    parsed = JSON.parse(fs.readFileSync(artifactsJson, 'utf8'));
  } catch {
    return artifacts;
  }

  const list = parsed && Array.isArray(parsed.artifacts) ? parsed.artifacts : [];
  for (const artifact of list.slice(0, 500)) {
    const report = artifact && parseReportName(artifact.name);
    if (!report || artifact.expired === true) {
      continue;
    }
    const id = Number.isSafeInteger(artifact.id) && artifact.id > 0 ? artifact.id : null;
    // A re-run can leave several artifacts with the same name; the highest id is the newest.
    const existing = artifacts.get(report.name);
    if (existing && (id === null || (existing.id !== null && existing.id >= id))) {
      continue;
    }
    const expiresAt =
      typeof artifact.expires_at === 'string' ? new Date(artifact.expires_at) : null;
    artifacts.set(report.name, {
      id,
      expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
    });
  }
  return artifacts;
}

// One report name per line, for every CT job in the CI run, so a job that uploaded nothing
// still shows up as a run without a report.
function readExpectedRuns(expectedRuns) {
  if (!expectedRuns) {
    return [];
  }
  try {
    const stat = fs.statSync(expectedRuns);
    if (!stat.isFile() || stat.size > 100_000) {
      return [];
    }
    return fs
      .readFileSync(expectedRuns, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => parseReportName(line));
  } catch {
    return [];
  }
}

function loadReports(reportsDir, artifacts, expectedRuns) {
  const names = new Set([...artifacts.keys(), ...expectedRuns]);
  try {
    for (const entry of fs.readdirSync(reportsDir, { withFileTypes: true })) {
      if (entry.isDirectory() && parseReportName(entry.name)) {
        names.add(entry.name);
      }
    }
  } catch {
    // A missing reports directory leaves every listed artifact without a summary.
  }

  return [...names]
    .map(parseReportName)
    .sort(compareReports)
    .slice(0, MAX_REPORTS)
    .map((report) => ({
      ...report,
      label: `React ${report.reactVersion} · ${report.browser}`,
      summary: readSummary(path.join(reportsDir, report.name, SUMMARY_RELATIVE_PATH)),
      artifact: artifacts.get(report.name) ?? null,
    }));
}

function stripAnsi(str) {
  // eslint-disable-next-line no-control-regex The regex is specifically matching ANSI escape sequences (ESC[...m) to strip terminal color codes from strings.
  return str.replace(/\u001b\[[0-9;]*m/g, '');
}

function extractErrorSnippet(message) {
  if (!message) return '';

  const clean = stripAnsi(message);
  const parts = [];

  const expectMatch = clean.match(/expect\(.*?\)\.[\w.]+\(.*?\)/s);
  if (expectMatch) {
    parts.push(expectMatch[0].replace(/\s+/g, ' ').trim());
  }

  const expectedMatch = clean.match(/Expected\s*(?:string|substring|value|pattern)?:\s*(.+)/i);
  const receivedMatch = clean.match(/Received\s*(?:string|value|element)?:\s*(.+)/i);
  if (expectedMatch && receivedMatch) {
    parts.push(`Expected: ${expectedMatch[1].trim()}, Received: ${receivedMatch[1].trim()}`);
  }

  if (parts.length > 0) {
    const combined = parts.join(' — ');
    return combined.length > 250 ? `${combined.slice(0, 250)}…` : combined;
  }

  const firstLine = clean.split('\n').find((l) => l.trim().length > 0) ?? '';
  const trimmed = firstLine.trim();
  return trimmed.length > 200 ? `${trimmed.slice(0, 200)}…` : trimmed;
}

function displayTestName(test) {
  const prefix = `${test.file} > `;
  const name =
    test.file && test.name.startsWith(prefix) ? test.name.slice(prefix.length) : test.name;
  return name.split(' > ').join(' › ');
}

function mostCommon(values) {
  const counts = new Map();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  let best = values[0];
  for (const [value, count] of counts) {
    if (count > counts.get(best)) {
      best = value;
    }
  }
  return best;
}

// Merges the same test across runs and groups failures by the set of runs they failed in.
function collectFailures(reports) {
  const byTest = new Map();
  for (const report of reports) {
    for (const test of report.summary?.tests ?? []) {
      const key = JSON.stringify([test.file, test.name]);
      if (!byTest.has(key)) {
        byTest.set(key, { file: test.file, name: test.name, failed: [], flaky: [] });
      }
      byTest.get(key)[test.finalStatus].push({ report, test });
    }
  }

  const failed = [];
  const flaky = [];
  for (const entry of byTest.values()) {
    if (entry.failed.length > 0) {
      failed.push({
        file: entry.file,
        name: displayTestName(entry),
        reports: entry.failed.map(({ report }) => report),
        category: mostCommon(entry.failed.map(({ test }) => test.failureCategory)),
        snippet: extractErrorSnippet(entry.failed[0].test.failureMessage),
      });
    } else {
      flaky.push({
        file: entry.file,
        name: displayTestName(entry),
        reports: entry.flaky.map(({ report }) => report),
      });
    }
  }

  const groups = new Map();
  for (const failure of failed) {
    const key = failure.reports.map((report) => report.name).join(',');
    if (!groups.has(key)) {
      groups.set(key, { reports: failure.reports, tests: [] });
    }
    groups.get(key).tests.push(failure);
  }

  const sortedGroups = [...groups.values()].sort(
    (left, right) =>
      right.reports.length - left.reports.length || right.tests.length - left.tests.length
  );

  return { failed, flaky, groups: sortedGroups };
}

function pluralize(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function formatDate(date) {
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

function artifactUrl(context, artifact) {
  if (!context.repo || !context.runId || !artifact?.id) {
    return null;
  }
  return `https://github.com/${context.repo}/actions/runs/${context.runId}/artifacts/${artifact.id}`;
}

function buildFooter(context, reports) {
  const parts = [];
  if (context.sha) {
    parts.push(`Updated for commit \`${context.sha.slice(0, 7)}\``);
  }
  if (context.repo && context.runId) {
    parts.push(`[CI run](https://github.com/${context.repo}/actions/runs/${context.runId})`);
  }
  const expiries = reports
    .map((report) => report.artifact?.expiresAt)
    .filter(Boolean)
    .sort((left, right) => left - right);
  if (expiries.length > 0) {
    parts.push(`reports expire ${formatDate(expiries[0])}`);
  }
  if (reports.some((report) => report.summary || report.artifact)) {
    parts.push('unzip a report, then run `npx playwright show-report playwright-report`');
  }
  return parts.length > 0 ? `<sub>${parts.join(' · ')}</sub>` : '';
}

function renderTestList(lines, tests, limit, renderTest) {
  let lastFile = null;
  for (const test of tests.slice(0, limit)) {
    if (test.file !== lastFile) {
      if (lastFile !== null) {
        lines.push('');
      }
      lines.push(`**${safeInline(test.file, 220) || 'unknown file'}**`);
      lastFile = test.file;
    }
    renderTest(test);
  }
}

// `onlyInRun` maps a report to its count of failures seen nowhere else; null hides the column.
function renderRunTable(lines, reports, context, onlyInRun) {
  const showLinks = reports.some((report) => artifactUrl(context, report.artifact));
  const showOnlyInRun = onlyInRun !== null;
  const header = ['Test run', 'Failing in this run'];
  const align = ['---', '---:'];
  if (showOnlyInRun) {
    header.push('Only in this run');
    align.push('---:');
  }
  header.push('Flaky');
  align.push('---:');
  if (showLinks) {
    header.push('Report');
    align.push('---');
  }
  lines.push(`| ${header.join(' | ')} |`);
  lines.push(`| ${align.join(' | ')} |`);
  for (const report of reports) {
    const cells = [];
    if (report.summary) {
      const { failed: runFailed, flaky: runFlaky } = report.summary.totals;
      const icon = runFailed > 0 ? '❌' : runFlaky > 0 ? '⚠️' : '✅';
      cells.push(`${icon} ${report.label}`, String(runFailed));
      if (showOnlyInRun) {
        cells.push(String(onlyInRun.get(report) ?? 0));
      }
      cells.push(String(runFlaky));
    } else {
      cells.push(`⚠️ ${report.label}`, 'no report');
      if (showOnlyInRun) {
        cells.push('—');
      }
      cells.push('no report');
    }
    if (showLinks) {
      const url = artifactUrl(context, report.artifact);
      cells.push(url ? `[download](${url})` : '—');
    }
    lines.push(`| ${cells.join(' | ')} |`);
  }
  lines.push('');
}

function buildFailingComment(reports, failures, context, limits) {
  const { failed, flaky, groups } = failures;
  const validReports = reports.filter((report) => report.summary);
  // When a summary is missing records, no run can have fewer failures than the worst single run.
  const complete = validReports.every((report) => report.summary.complete);
  const maxFailed = Math.max(0, ...validReports.map((report) => report.summary.totals.failed));
  const maxFlaky = Math.max(0, ...validReports.map((report) => report.summary.totals.flaky));
  const failedCount = complete ? failed.length : Math.max(failed.length, maxFailed);
  const flakyCount = complete ? flaky.length : Math.max(flaky.length, maxFlaky);
  const open = failedCount + flakyCount <= EXPAND_THRESHOLD ? ' open' : '';
  // A test can only be called exclusive to some runs when every run has all its records.
  const exclusive = complete && validReports.length === reports.length;

  const multipleRuns = reports.length > 1;
  const scope = multipleRuns ? ` across ${reports.length} test runs` : '';
  const lines = [`${COMMENT_MARKER} state=failing -->`];
  if (failedCount > 0) {
    const flakySuffix = flakyCount > 0 ? `, ${pluralize(flakyCount, 'flaky test')}` : '';
    lines.push(`## ❌ CT Triage: ${pluralize(failedCount, 'failing test')}${flakySuffix}${scope}`);
  } else {
    lines.push(`## ⚠️ CT Triage: ${pluralize(flakyCount, 'flaky test')}${scope}`);
  }
  lines.push('');

  const onlyInRun = new Map();
  for (const failure of failed) {
    if (failure.reports.length === 1) {
      const [report] = failure.reports;
      onlyInRun.set(report, (onlyInRun.get(report) ?? 0) + 1);
    }
  }

  const showOnlyInRun = multipleRuns && failed.length > 0 && exclusive;
  renderRunTable(lines, reports, context, showOnlyInRun ? onlyInRun : null);
  if (multipleRuns) {
    lines.push(
      '<sub>A test that fails or is flaky in several runs is counted in each of them.</sub>'
    );
    lines.push('');
  }

  if (failed.length > 0) {
    const categoryCounts = new Map();
    for (const failure of failed) {
      categoryCounts.set(failure.category, (categoryCounts.get(failure.category) ?? 0) + 1);
    }
    const categories = [...categoryCounts].sort(
      ([leftName, leftCount], [rightName, rightCount]) =>
        rightCount - leftCount || leftName.localeCompare(rightName)
    );
    lines.push('| Category | Tests | Likely cause |');
    lines.push('| --- | ---: | --- |');
    for (const [category, count] of categories) {
      lines.push(`| ${category} | ${count} | ${TRIAGE_HINTS[category] ?? TRIAGE_HINTS.unknown} |`);
    }
    lines.push('');
  }

  const validCount = validReports.length;
  let remainingFailed = limits.failed;
  for (const group of groups.slice(0, MAX_GROUPS)) {
    const labels = group.reports.map((report) => report.label);
    let title;
    if (validCount === 1) {
      title = 'Failing tests';
    } else if (group.reports.length === reports.length) {
      title = `Fail in all ${validCount} runs`;
    } else {
      title = `${exclusive ? 'Only' : 'Seen'} in ${labels.join(', ')}`;
    }

    lines.push(`<details${open}>`);
    lines.push(`<summary><b>${title} (${group.tests.length})</b></summary>`);
    lines.push('');

    const snippets = new Set(group.tests.map((test) => test.snippet));
    const sharedSnippet = snippets.size === 1 ? group.tests[0].snippet : null;
    if (sharedSnippet) {
      lines.push(`All fail with: ${safeInline(sharedSnippet, 250)}`);
      lines.push('');
    }

    const shown = Math.min(group.tests.length, remainingFailed);
    renderTestList(lines, group.tests, shown, (test) => {
      lines.push(`- ${safeInline(test.name, 240)} · ${test.category}`);
      if (!sharedSnippet && test.snippet) {
        lines.push(`  > ${safeInline(test.snippet, 250)}`);
      }
    });
    remainingFailed -= shown;

    if (group.tests.length > shown) {
      if (shown > 0) {
        lines.push('');
      }
      lines.push(`… ${group.tests.length - shown} more in the report artifacts`);
    }
    lines.push('');
    lines.push('</details>');
    lines.push('');
  }

  const hiddenGroups = groups.slice(MAX_GROUPS);
  if (hiddenGroups.length > 0) {
    const hiddenTests = hiddenGroups.reduce((count, group) => count + group.tests.length, 0);
    lines.push(
      `${pluralize(hiddenTests, 'more failing test')} in ${pluralize(hiddenGroups.length, 'other combination')} of runs.`
    );
    lines.push('');
  }

  const unlistedFailed = failedCount - failed.length;
  if (unlistedFailed > 0) {
    lines.push(`${pluralize(unlistedFailed, 'more failing test')} not listed in the summaries.`);
    lines.push('');
  }

  if (flakyCount > 0) {
    lines.push(`<details${open}>`);
    lines.push(`<summary><b>Flaky tests, passed on retry (${flakyCount})</b></summary>`);
    lines.push('');
    const shown = Math.min(flaky.length, limits.flaky);
    renderTestList(lines, flaky, shown, (test) => {
      const where =
        test.reports.length === validCount && validCount > 1
          ? `all ${validCount} runs`
          : test.reports.map((report) => report.label).join(', ');
      lines.push(`- ${safeInline(test.name, 240)} · ${where}`);
    });
    if (flakyCount > shown) {
      if (shown > 0) {
        lines.push('');
      }
      lines.push(`… ${flakyCount - shown} more in the report artifacts`);
    }
    lines.push('');
    lines.push('</details>');
    lines.push('');
  }

  lines.push(buildFooter(context, reports));
  return lines.join('\n');
}

function buildPassingComment(reports, context) {
  const scope = reports.length > 1 ? ` in ${reports.length} test runs` : '';
  const lines = [
    `${COMMENT_MARKER} state=passing -->`,
    `## ✅ CT Triage: all component tests passing${scope}`,
    '',
    `Checked: ${reports.map((report) => report.label).join(', ')}`,
    '',
  ];
  const parts = [];
  if (context.sha) {
    parts.push(`Updated for commit \`${context.sha.slice(0, 7)}\``);
  }
  if (context.repo && context.runId) {
    parts.push(`[CI run](https://github.com/${context.repo}/actions/runs/${context.runId})`);
  }
  if (parts.length > 0) {
    lines.push(`<sub>${parts.join(' · ')}</sub>`);
  }
  return lines.join('\n');
}

// No failing or flaky tests, but some runs have no report (for example, setup failed before the
// tests started), so the results are unknown rather than passing.
function buildIncompleteComment(reports, context) {
  const missing = reports.filter((report) => !report.summary).length;
  const lines = [
    `${COMMENT_MARKER} state=incomplete -->`,
    `## ⚠️ CT Triage: no report from ${missing} of ${pluralize(reports.length, 'test run')}`,
    '',
  ];
  renderRunTable(lines, reports, context, null);
  lines.push(
    'A run without a report stopped before its tests finished. Check the CI run for the error.'
  );
  lines.push('');
  lines.push(buildFooter(context, reports));
  return lines.join('\n');
}

function buildComment(reports, context = {}) {
  if (reports.length === 0) {
    return null;
  }

  const validReports = reports.filter((report) => report.summary);
  const hasProblems = validReports.some(
    (report) => report.summary.totals.failed > 0 || report.summary.totals.flaky > 0
  );
  if (!hasProblems) {
    // Only report a pass when every run produced a summary.
    return validReports.length === reports.length
      ? buildPassingComment(reports, context)
      : buildIncompleteComment(reports, context);
  }

  const failures = collectFailures(validReports);
  const comment = buildFailingComment(reports, failures, context, {
    failed: MAX_LISTED_FAILED,
    flaky: MAX_LISTED_FLAKY,
  });
  if (comment.length <= MAX_COMMENT_LENGTH) {
    return comment;
  }
  return buildFailingComment(reports, failures, context, { failed: 0, flaky: 0 });
}

function main() {
  const args = parseArgs(process.argv);
  const artifacts = readArtifacts(args.artifactsJson);
  const reports = loadReports(args.reportsDir, artifacts, readExpectedRuns(args.expectedRuns));
  const comment = buildComment(reports, { repo: args.repo, runId: args.runId, sha: args.sha });
  if (comment) {
    process.stdout.write(comment);
  }
}

main();
