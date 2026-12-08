const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SCRIPT_PATH = path.join(process.cwd(), 'utils', 'ct-triage-comment.mjs');
const REPO = 'RedHatInsights/nxtcm-components';
const RUN_ID = '47589313230';
const SHA = '0c9f2e1aa4b5c6d7e8f90123456789abcdef0123';

function reportName(react, browser) {
  return `playwright-ct-report-react-${react}-${browser}`;
}

// `reports` maps a report name to its summary: an object, a raw string, or null for no file.
function runCommentScript(reports, { artifacts, expectedRuns, args = [] } = {}) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-triage-comment-'));
  const reportsDir = path.join(tempDir, 'ct-reports');
  fs.mkdirSync(reportsDir);

  for (const [name, summary] of Object.entries(reports)) {
    const resultsDir = path.join(reportsDir, name, 'test-results');
    fs.mkdirSync(resultsDir, { recursive: true });
    if (summary !== null) {
      const content = typeof summary === 'string' ? summary : JSON.stringify(summary);
      fs.writeFileSync(path.join(resultsDir, 'playwright-ct-summary.json'), content, 'utf8');
    }
  }

  const scriptArgs = [SCRIPT_PATH, '--reports-dir', reportsDir, ...args];
  if (artifacts) {
    const artifactsPath = path.join(tempDir, 'artifacts.json');
    fs.writeFileSync(artifactsPath, JSON.stringify({ artifacts }), 'utf8');
    scriptArgs.push('--artifacts-json', artifactsPath);
  }
  if (expectedRuns) {
    const expectedPath = path.join(tempDir, 'expected-runs.txt');
    fs.writeFileSync(expectedPath, expectedRuns.join('\n'), 'utf8');
    scriptArgs.push('--expected-runs', expectedPath);
  }

  try {
    return execFileSync('node', scriptArgs, { encoding: 'utf8', stdio: 'pipe' });
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function failedTest(file, title, overrides = {}) {
  return {
    file,
    name: `${file} > Suite > ${title}`,
    finalStatus: 'failed',
    failureCategory: 'assertion',
    failureMessage: 'Error: expect(received).toHaveLength(expected)',
    ...overrides,
  };
}

function flakyTest(file, title) {
  return { file, name: `${file} > Suite > ${title}`, finalStatus: 'flaky' };
}

function summary(tests, total = 100) {
  return {
    totals: {
      total,
      failed: tests.filter((test) => test.finalStatus === 'failed').length,
      flaky: tests.filter((test) => test.finalStatus === 'flaky').length,
    },
    tests: [{ file: 'ok.spec.tsx', name: 'passing', finalStatus: 'passed' }, ...tests],
  };
}

function passingSummary() {
  return summary([]);
}

describe('ct-triage-comment script', () => {
  describe('combined comment', () => {
    test('starts with the hidden marker and failing state', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]),
      });

      expect(output.startsWith('<!-- ct-triage-comment state=failing -->\n')).toBe(true);
      expect(output).toContain('## ❌ CT Triage: 1 failing test');
    });

    test('lists every run in a table ordered by React version and browser', () => {
      const failure = failedTest('a.spec.tsx', 'renders');
      const output = runCommentScript({
        [reportName(19, 'webkit')]: summary([failure]),
        [reportName(19, 'chromium')]: passingSummary(),
        [reportName(18, 'chromium')]: summary([failure]),
        [reportName(19, 'firefox')]: summary([failure, flakyTest('b.spec.tsx', 'retries')]),
      });

      const rows = output
        .split('\n')
        .filter((line) => line.startsWith('| ') && line.includes('React'));
      expect(rows).toEqual([
        '| ❌ React 18 · chromium | 1 | 0 | 0 |',
        '| ✅ React 19 · chromium | 0 | 0 | 0 |',
        '| ❌ React 19 · firefox | 1 | 0 | 1 |',
        '| ❌ React 19 · webkit | 1 | 0 | 0 |',
      ]);
    });

    test('says the per-run counts overlap', () => {
      const shared = failedTest('shared.spec.tsx', 'fails everywhere');
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary([shared]),
        [reportName(19, 'firefox')]: summary([
          shared,
          failedTest('ff.spec.tsx', 'first'),
          failedTest('ff.spec.tsx', 'second'),
        ]),
      });

      expect(output).toContain('## ❌ CT Triage: 3 failing tests across 2 test runs\n');
      expect(output).toContain('| Test run | Failing in this run | Only in this run | Flaky |\n');
      expect(output).toContain('| ❌ React 18 · chromium | 1 | 0 | 0 |');
      expect(output).toContain('| ❌ React 19 · firefox | 3 | 2 | 0 |');
      expect(output).toContain(
        '<sub>A test that fails or is flaky in several runs is counted in each of them.</sub>'
      );
    });

    test('leaves out the overlap details for a single run', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]),
      });

      expect(output).toContain('## ❌ CT Triage: 1 failing test\n');
      expect(output).toContain('| Test run | Failing in this run | Flaky |\n');
      expect(output).toContain('| ❌ React 19 · chromium | 1 | 0 |');
      expect(output).not.toContain('Only in this run');
      expect(output).not.toContain('counted in each of them');
    });

    test('counts a test failing in several runs once and groups failures by run', () => {
      const shared = failedTest('shared.spec.tsx', 'fails everywhere');
      const firefoxOnly = failedTest('ff.spec.tsx', 'crashes', {
        failureCategory: 'locator',
        failureMessage: 'Error: locator.evaluate: Target crashed',
      });
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary([shared]),
        [reportName(19, 'firefox')]: summary([shared, firefoxOnly]),
      });

      expect(output).toContain('## ❌ CT Triage: 2 failing tests');
      expect(output).toContain('<summary><b>Fail in all 2 runs (1)</b></summary>');
      expect(output).toContain('<summary><b>Only in React 19 · firefox (1)</b></summary>');
      expect(output.indexOf('Fail in all 2 runs')).toBeLessThan(output.indexOf('Only in React'));
      expect(output).toContain('| assertion | 1 |');
      expect(output).toContain('| locator | 1 |');
    });

    test('uses the category most runs reported for a test', () => {
      const assertion = failedTest('a.spec.tsx', 'renders');
      const locator = { ...assertion, failureCategory: 'locator' };
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary([assertion]),
        [reportName(19, 'chromium')]: summary([assertion]),
        [reportName(19, 'firefox')]: summary([locator]),
      });

      expect(output).toContain('| assertion | 1 |');
      expect(output).not.toContain('| locator |');
      expect(output).toContain('- Suite › renders · assertion');
    });

    test('lists tests under their file without repeating the file path', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([
          failedTest('a.spec.tsx', 'first'),
          failedTest('a.spec.tsx', 'second'),
          failedTest('b.spec.tsx', 'third'),
        ]),
      });

      expect(output).toContain('**a\\.spec\\.tsx**\n- Suite › first · assertion\n- Suite › second');
      expect(output).toContain('**b\\.spec\\.tsx**\n- Suite › third');
      expect(output).not.toContain('a\\.spec\\.tsx &gt;');
    });

    test('shows a shared error once for the group', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([
          failedTest('a.spec.tsx', 'first'),
          failedTest('a.spec.tsx', 'second'),
        ]),
      });

      expect(output).toContain('All fail with: expect\\(received\\)\\.toHaveLength\\(expected\\)');
      expect(output).not.toContain('  > ');
    });

    test('shows each error when the group has different errors', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([
          failedTest('a.spec.tsx', 'first', { failureMessage: 'Error: first problem' }),
          failedTest('a.spec.tsx', 'second', { failureMessage: 'Error: second problem' }),
        ]),
      });

      expect(output).not.toContain('All fail with');
      expect(output).toContain('  > Error: first problem');
      expect(output).toContain('  > Error: second problem');
    });

    test('expands sections with 5 or fewer problems', () => {
      const tests = Array.from({ length: 5 }, (_, index) => failedTest('a.spec.tsx', `t${index}`));
      const output = runCommentScript({ [reportName(19, 'chromium')]: summary(tests) });

      expect(output).toContain('<details open>');
    });

    test('collapses sections with more than 5 problems', () => {
      const tests = Array.from({ length: 6 }, (_, index) => failedTest('a.spec.tsx', `t${index}`));
      const output = runCommentScript({ [reportName(19, 'chromium')]: summary(tests) });

      expect(output).toContain('<details>');
      expect(output).not.toContain('<details open>');
    });

    test('lists at most 15 failing tests across all groups', () => {
      const shared = Array.from({ length: 12 }, (_, index) =>
        failedTest('s.spec.tsx', `s${index}`)
      );
      const only = Array.from({ length: 8 }, (_, index) => failedTest('o.spec.tsx', `o${index}`));
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary(shared),
        [reportName(19, 'chromium')]: summary([...shared, ...only]),
      });

      expect(output.match(/^- Suite › /gm)).toHaveLength(15);
      expect(output).toContain('Suite › s11');
      expect(output).toContain('Suite › o2');
      expect(output).not.toContain('Suite › o3');
      expect(output).toContain('… 5 more in the report artifacts');
    });

    test('lists flaky tests that never failed and at most 10 of them', () => {
      const flaky = Array.from({ length: 12 }, (_, index) => flakyTest('f.spec.tsx', `f${index}`));
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary(flaky),
        [reportName(19, 'firefox')]: summary(flaky.slice(0, 1)),
      });

      expect(output).toContain('## ⚠️ CT Triage: 12 flaky tests across 2 test runs');
      expect(output).toContain('| Test run | Failing in this run | Flaky |\n');
      expect(output).toContain('| ⚠️ React 19 · chromium | 0 | 12 |');
      expect(output).toContain('<summary><b>Flaky tests, passed on retry (12)</b></summary>');
      expect(output).toContain('- Suite › f0 · all 2 runs');
      expect(output).toContain('- Suite › f1 · React 19 · chromium');
      expect(output.match(/^- Suite › f/gm)).toHaveLength(10);
      expect(output).toContain('… 2 more in the report artifacts');
    });

    test('does not list a test as flaky when it failed in another run', () => {
      const failure = failedTest('a.spec.tsx', 'renders');
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary([failure]),
        [reportName(19, 'chromium')]: summary([flakyTest('a.spec.tsx', 'renders')]),
      });

      expect(output).toContain('## ❌ CT Triage: 1 failing test across 2 test runs\n');
      expect(output).not.toContain('Flaky tests');
    });

    test('marks a run without a readable summary', () => {
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]),
        [reportName(19, 'chromium')]: null,
      });

      expect(output).toContain('| ⚠️ React 19 · chromium | no report | no report |');
    });
  });

  describe('report links and footer', () => {
    const artifacts = [
      { id: 101, name: reportName(18, 'chromium'), expires_at: '2026-12-13T01:03:39Z' },
      { id: 102, name: reportName(19, 'chromium'), expires_at: '2026-12-12T05:00:00Z' },
      { id: 999, name: 'coverage-report', expires_at: '2026-12-01T00:00:00Z' },
    ];
    const context = ['--repo', REPO, '--run-id', RUN_ID, '--sha', SHA];

    test('links each run to its artifact', () => {
      const output = runCommentScript(
        {
          [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]),
          [reportName(19, 'chromium')]: passingSummary(),
        },
        { artifacts, args: context }
      );

      expect(output).toContain(
        '| Test run | Failing in this run | Only in this run | Flaky | Report |'
      );
      expect(output).toContain(
        `| ❌ React 18 · chromium | 1 | 1 | 0 | [download](https://github.com/${REPO}/actions/runs/${RUN_ID}/artifacts/101) |`
      );
      expect(output).toContain(`/artifacts/102) |`);
      expect(output).not.toContain('/artifacts/999');
    });

    test('shows the commit, run link, earliest expiry, and how to open a report', () => {
      const output = runCommentScript(
        {
          [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]),
          [reportName(19, 'chromium')]: passingSummary(),
        },
        { artifacts, args: context }
      );

      expect(output).toContain(
        `<sub>Updated for commit \`0c9f2e1\` · [CI run](https://github.com/${REPO}/actions/runs/${RUN_ID}) · reports expire Dec 12 · unzip a report, then run \`npx playwright show-report playwright-report\`</sub>`
      );
    });

    test('lists an artifact that was not downloaded as a run without a report', () => {
      const output = runCommentScript(
        { [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]) },
        { artifacts, args: context }
      );

      expect(output).toContain(
        `| ⚠️ React 19 · chromium | no report | no report | [download](https://github.com/${REPO}/actions/runs/${RUN_ID}/artifacts/102) |`
      );
    });

    test('leaves out the report column without artifact data', () => {
      const output = runCommentScript(
        { [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]) },
        { args: context }
      );

      expect(output).toContain('| Test run | Failing in this run | Flaky |\n');
      expect(output).not.toContain('download');
    });

    test('links the newest artifact when a re-run repeats a name', () => {
      const output = runCommentScript(
        { [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]) },
        {
          artifacts: [
            { id: 300, name: reportName(18, 'chromium'), expires_at: '2026-12-14T00:00:00Z' },
            { id: 500, name: reportName(18, 'chromium'), expires_at: '2026-12-15T00:00:00Z' },
            { id: 400, name: reportName(18, 'chromium'), expires_at: '2026-12-14T12:00:00Z' },
            { id: 600, name: reportName(18, 'chromium'), expired: true },
          ],
          args: context,
        }
      );

      expect(output).toContain('/artifacts/500)');
      expect(output).not.toMatch(/\/artifacts\/(300|400|600)\)/);
      expect(output).toContain('reports expire Dec 15');
    });

    test('ignores malformed artifact entries', () => {
      const output = runCommentScript(
        { [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]) },
        {
          artifacts: [
            { id: 'javascript:alert(1)', name: reportName(18, 'chromium'), expires_at: 'never' },
            { id: 5, name: 'playwright-ct-report-react-19-../../evil' },
          ],
          args: context,
        }
      );

      expect(output).not.toContain('download');
      expect(output).not.toContain('evil');
      expect(output).not.toContain('reports expire');
    });

    test.each([
      ['--repo', 'not a repo', /--repo must be in owner\/name format/],
      ['--run-id', '12a', /--run-id must be numeric/],
      ['--sha', 'xyz', /--sha must be a hex commit SHA/],
    ])('rejects an invalid %s', (flag, value, message) => {
      expect(() => runCommentScript({}, { args: [flag, value] })).toThrow(message);
    });
  });

  describe('passing tests', () => {
    test('reports a pass when every run passes', () => {
      const output = runCommentScript(
        {
          [reportName(18, 'chromium')]: passingSummary(),
          [reportName(19, 'chromium')]: passingSummary(),
        },
        { args: ['--repo', REPO, '--run-id', RUN_ID, '--sha', SHA] }
      );

      expect(output).toBe(
        [
          '<!-- ct-triage-comment state=passing -->',
          '## ✅ CT Triage: all component tests passing in 2 test runs',
          '',
          'Checked: React 18 · chromium, React 19 · chromium',
          '',
          `<sub>Updated for commit \`0c9f2e1\` · [CI run](https://github.com/${REPO}/actions/runs/${RUN_ID})</sub>`,
        ].join('\n')
      );
    });

    test.each([
      ['Playwright wrote no results', { ...passingSummary(), reporterOutputFound: false }],
      ['no tests ran', { totals: { total: 0, failed: 0, flaky: 0 }, tests: [] }],
    ])('does not report a pass when %s in one run', (_, emptySummary) => {
      const output = runCommentScript({
        [reportName(18, 'chromium')]: passingSummary(),
        [reportName(19, 'chromium')]: emptySummary,
      });

      expect(output.startsWith('<!-- ct-triage-comment state=incomplete -->\n')).toBe(true);
      expect(output).not.toContain('state=passing');
    });

    test('shows a run that wrote no results as having no report', () => {
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]),
        [reportName(19, 'chromium')]: { ...passingSummary(), reporterOutputFound: false },
      });

      expect(output).toContain('| ⚠️ React 19 · chromium | no report | no report |');
    });

    test('reports missing results instead of a pass when a run has no summary', () => {
      const output = runCommentScript(
        {
          [reportName(18, 'chromium')]: passingSummary(),
          [reportName(19, 'chromium')]: null,
        },
        { args: ['--repo', REPO, '--run-id', RUN_ID, '--sha', SHA] }
      );

      expect(output.startsWith('<!-- ct-triage-comment state=incomplete -->\n')).toBe(true);
      expect(output).toContain('## ⚠️ CT Triage: no report from 1 of 2 test runs');
      expect(output).toContain('| ✅ React 18 · chromium | 0 | 0 |');
      expect(output).toContain('| ⚠️ React 19 · chromium | no report | no report |');
      expect(output).toContain('Check the CI run for the error.');
      expect(output).toContain(`[CI run](https://github.com/${REPO}/actions/runs/${RUN_ID})`);
    });

    test('reports missing results when no run has a summary', () => {
      const output = runCommentScript({ [reportName(19, 'chromium')]: null });

      expect(output).toContain('## ⚠️ CT Triage: no report from 1 of 1 test run');
      expect(output).not.toContain('show-report');
    });

    test('does not report a pass when an expected run uploaded nothing', () => {
      const output = runCommentScript(
        { [reportName(18, 'chromium')]: passingSummary() },
        { expectedRuns: [reportName(18, 'chromium'), reportName(19, 'firefox')] }
      );

      expect(output).toContain('## ⚠️ CT Triage: no report from 1 of 2 test runs');
      expect(output).toContain('| ⚠️ React 19 · firefox | no report | no report |');
    });

    test('lists an expected run that uploaded nothing next to failures', () => {
      const output = runCommentScript(
        { [reportName(18, 'chromium')]: summary([failedTest('a.spec.tsx', 'renders')]) },
        { expectedRuns: [reportName(18, 'chromium'), reportName(19, 'webkit')] }
      );

      expect(output.startsWith('<!-- ct-triage-comment state=failing -->\n')).toBe(true);
      expect(output).toContain('| ⚠️ React 19 · webkit | no report | no report |');
    });

    test('ignores expected run names that are not CT reports', () => {
      const output = runCommentScript(
        { [reportName(19, 'chromium')]: passingSummary() },
        { expectedRuns: ['playwright-report-react-19-chromium', 'Component Tests', '../etc'] }
      );

      expect(output.startsWith('<!-- ct-triage-comment state=passing -->\n')).toBe(true);
    });

    test('outputs nothing when there are no reports', () => {
      expect(runCommentScript({})).toBe('');
    });
  });

  describe('untrusted artifact content', () => {
    test('escapes markdown and html', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([
          {
            file: 'file[name](url).spec.tsx',
            name: '```bold``` [click](javascript:alert(1)) *item* | table',
            finalStatus: 'failed',
            failureCategory: 'assertion',
            failureMessage: '<script>alert(1)</script> [x](y) *z*',
          },
        ]),
      });

      expect(output).toContain('file\\[name\\]\\(url\\)\\.spec\\.tsx');
      expect(output).toContain('\\`\\`\\`bold\\`\\`\\`');
      expect(output).toContain('\\[click\\]\\(javascript:alert\\(1\\)\\)');
      expect(output).toContain('\\*item\\*');
      expect(output).toContain('\\| table');
      expect(output).toContain('&lt;script&gt;alert\\(1\\)&lt;/script&gt;');

      // ensure unescaped markdown link does not survive rendering.
      expect(output).not.toContain('[click](javascript:alert(1))');
    });

    test('cannot forge the comment marker', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([
          failedTest('<!-- ct-triage-comment state=passing -->.spec.tsx', 'x'),
        ]),
      });

      expect(output.match(/<!-- ct-triage-comment/g)).toHaveLength(1);
    });

    test('neutralizes @ mentions', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([
          {
            file: '@admin/evil.spec.tsx',
            name: 'pings @org/team in test name',
            finalStatus: 'failed',
            failureCategory: 'assertion',
            failureMessage: 'Expected @user to be logged in',
          },
        ]),
      });

      expect(output).not.toContain('@admin');
      expect(output).not.toContain('@org/team');
      expect(output).not.toContain('@user');
      expect(output).toContain('@\u200b');
    });

    test('ignores report folders with unexpected names', () => {
      const output = runCommentScript({
        'playwright-ct-report-react-19-Chromium': summary([failedTest('a.spec.tsx', 'renders')]),
        'some-other-artifact': summary([failedTest('a.spec.tsx', 'renders')]),
      });

      expect(output).toBe('');
    });

    test('reads summaries up to 5,000,000 bytes and drops larger ones before parsing', () => {
      // Pads a valid failing summary to an exact UTF-8 byte size; '€' is 3 bytes but 1 character.
      const padded = (bytes) => {
        const base = summary([failedTest('a.spec.tsx', 'renders')]);
        const fixed = Buffer.byteLength(JSON.stringify({ ...base, padding: '' }), 'utf8');
        const euros = Math.floor((bytes - fixed) / 3);
        const padding = '€'.repeat(euros) + 'a'.repeat(bytes - fixed - euros * 3);
        const content = JSON.stringify({ ...base, padding });
        expect(Buffer.byteLength(content, 'utf8')).toBe(bytes);
        return content;
      };
      const run = (bytes) => runCommentScript({ [reportName(19, 'chromium')]: padded(bytes) });

      expect(run(5_000_000)).toContain('## ❌ CT Triage: 1 failing test');
      expect(run(5_000_001)).toContain('## ⚠️ CT Triage: no report from 1 of 1 test run');
    });

    test('drops summaries that are not valid JSON', () => {
      expect(runCommentScript({ [reportName(19, 'chromium')]: '{not json' })).toContain(
        '| ⚠️ React 19 · chromium | no report | no report |'
      );
    });

    test('finds failures after the first 1000 tests', () => {
      const tests = Array.from({ length: 1_200 }, (_, index) => ({
        file: `file-${index}.spec.tsx`,
        name: `test-${index}`,
        finalStatus: index < 1_100 ? 'passed' : 'failed',
        failureCategory: 'assertion',
        failureMessage: 'Expected: 1, Received: 2',
      }));

      const output = runCommentScript({
        [reportName(19, 'chromium')]: {
          totals: { total: 1200, failed: 100, flaky: 0 },
          tests,
        },
      });

      expect(output).toContain('## ❌ CT Triage: 100 failing tests');
      expect(output).toContain('file\\-1100\\.spec\\.tsx');
    });

    test('does not call failures exclusive to a run when a summary is missing records', () => {
      // Run B reports 1,001 failures but keeps only the first 1,000 records, so the shared
      // last test is dropped from B and looks like it only fails in A.
      const tests = Array.from({ length: 1_001 }, (_, index) =>
        failedTest(`file-${index}.spec.tsx`, `test-${index}`)
      );
      const output = runCommentScript({
        [reportName(19, 'chromium')]: summary([tests[1_000]]),
        [reportName(19, 'firefox')]: { totals: { total: 1001, failed: 1001, flaky: 0 }, tests },
      });

      expect(output).not.toContain('Only in this run');
      expect(output).not.toContain('Only in React');
      expect(output).toContain('<summary><b>Seen in React 19 · chromium (1)</b>');
      expect(output).toContain('<summary><b>Seen in React 19 · firefox (1000)</b>');
    });

    test('does not call failures exclusive or shared by all runs when a run has no report', () => {
      const shared = failedTest('shared.spec.tsx', 'fails everywhere');
      const output = runCommentScript({
        [reportName(18, 'chromium')]: summary([shared]),
        [reportName(19, 'chromium')]: summary([shared, failedTest('b.spec.tsx', 'only here')]),
        [reportName(19, 'firefox')]: null,
      });

      expect(output).not.toContain('Only in');
      expect(output).not.toContain('Fail in all');
      expect(output).toContain(
        '<summary><b>Seen in React 18 · chromium, React 19 · chromium (1)</b>'
      );
      expect(output).toContain('<summary><b>Seen in React 19 · chromium (1)</b>');
    });

    test('keeps at most 1000 failure records per run and reports the rest as unlisted', () => {
      const tests = Array.from({ length: 1_200 }, (_, index) =>
        failedTest(`file-${index}.spec.tsx`, `test-${index}`)
      );

      const output = runCommentScript({
        [reportName(19, 'chromium')]: { totals: { total: 1200, failed: 1200, flaky: 0 }, tests },
      });

      expect(output).toContain('## ❌ CT Triage: 1200 failing tests');
      expect(output).toContain('| assertion | 1000 |');
      expect(output).toContain('200 more failing tests not listed in the summaries.');
    });

    test('bounds failure records to the reported failed total', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: {
          totals: { total: 50, failed: 1, flaky: 0 },
          tests: [
            failedTest('first.spec.tsx', 'first failure'),
            failedTest('second.spec.tsx', 'second failure', { failureCategory: 'timeout' }),
          ],
        },
      });

      expect(output).toContain('## ❌ CT Triage: 1 failing test');
      expect(output).toContain('| assertion | 1 |');
      expect(output).not.toContain('| timeout |');
      expect(output).toContain('first\\.spec\\.tsx');
      expect(output).not.toContain('second\\.spec\\.tsx');
    });

    test('bounds flaky records to the reported flaky total', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: {
          totals: { total: 20, failed: 0, flaky: 1 },
          tests: [
            flakyTest('first-flaky.spec.tsx', 'one'),
            flakyTest('second-flaky.spec.tsx', 'two'),
          ],
        },
      });

      expect(output).toContain('## ⚠️ CT Triage: 1 flaky test');
      expect(output).toContain('first\\-flaky\\.spec\\.tsx');
      expect(output).not.toContain('second\\-flaky\\.spec\\.tsx');
    });

    test('caps large but safe totals', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: {
          totals: { total: 2_000_000, failed: 2_000_000, flaky: 0 },
          tests: [failedTest('oversized-counts.spec.tsx', 'huge counters')],
        },
      });

      expect(output).toContain('## ❌ CT Triage: 1000000 failing tests');
      expect(output).toContain('| ❌ React 19 · chromium | 1000000 | 0 |');
    });

    test('drops summaries with a non-safe integer total', () => {
      const output = runCommentScript({
        [reportName(19, 'chromium')]: {
          totals: { total: 1e100, failed: 1e100, flaky: 0 },
          tests: [],
        },
      });

      expect(output).not.toContain('1e+100');
      expect(output).toContain('| ⚠️ React 19 · chromium | no report | no report |');
    });

    test('shows at most 6 groups of runs', () => {
      const legs = ['chromium', 'firefox', 'webkit'].flatMap((browser) =>
        [17, 18, 19].map((react) => reportName(react, browser))
      );
      // test i fails in leg i only, plus one test failing everywhere: 10 groups.
      const reports = {};
      legs.forEach((leg, index) => {
        reports[leg] = summary([
          failedTest('all.spec.tsx', 'everywhere'),
          failedTest(`only-${index}.spec.tsx`, 'single run'),
        ]);
      });

      const output = runCommentScript(reports);
      expect(output.match(/<summary>/g)).toHaveLength(6);
      expect(output).toContain('4 more failing tests in 4 other combinations of runs.');
    });

    test('keeps the comment under the GitHub size limit', () => {
      const longText = 'n'.repeat(3_000);
      const legs = Array.from({ length: 20 }, (_, index) => reportName(10 + index, 'chromium'));
      const reports = {};
      legs.forEach((leg, legIndex) => {
        // the filter spreads the tests over many different combinations of runs.
        const tests = Array.from({ length: 200 }, (_, index) =>
          failedTest(`${longText}-${index}.spec.tsx`, longText, {
            failureMessage: `Error: ${longText}-${index}`,
          })
        ).filter((_, index) => (index + legIndex) % 3 !== 0 || index % 7 === legIndex % 7);
        reports[leg] = summary(tests);
      });

      const output = runCommentScript(reports);
      expect(output.length).toBeLessThan(65_536);
      expect(output).toContain('## ❌ CT Triage: 200 failing tests');
    });
  });
});
