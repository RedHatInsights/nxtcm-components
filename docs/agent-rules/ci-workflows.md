# CI workflows

rules for modifying GitHub Actions workflows in this repo.

## workflow files

| file | purpose | trigger |
|------|---------|---------|
| `ci.yml` | main CI — lint, type-check, unit test, CT, E2E, build, storybook, coverage contract | push to main, PRs |
| `ct-triage-comment.yml` | keeps one classified CT failure comment up to date on each PR | `workflow_run` (after CI completes) |
| `deploy-storybook.yml` | deploys storybook to pages | push to main |
| `check-links.yml` | validates documentation anchors and external links in docs/code | relevant PRs, scheduled + manual |

## action pinning (hard constraint)

all `uses:` references must pin to a full commit SHA, not a tag or branch:

```yaml
# correct
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

# wrong — supply chain risk
- uses: actions/checkout@v4
```

always add a comment with the human-readable version after the SHA.

## CI jobs structure

```text
lint → (independent)
type-check → (independent)
unit-test → (independent)
test (CT) → (independent)
e2e → (independent)
build → (independent)
storybook → (independent)
coverage-contract → needs: [unit-test, test, e2e]
```

jobs run in parallel except `coverage-contract` which assembles data from all test jobs.

## browser matrix

`test` (CT) and `e2e` use a matrix with `react: [18, 19]` and `browser: [chromium]`, plus `include` entries that add Firefox and WebKit for React 19 only. That gives four legs each: React 18 + Chromium, and React 19 + Chromium, Firefox and WebKit.

- each CT leg installs its engine with the `./.github/actions/playwright-install` composite action (never install all engines; see [playwright install and apt cache](#playwright-install-and-apt-cache)) and runs `-c playwright-ct.config.ts --project=components-${{ matrix.browser }}`
- each E2E leg runs `npm run test:e2e:container` with `PLAYWRIGHT_BROWSER: ${{ matrix.browser }}` and installs nothing: the pinned Playwright image already contains every engine, and `scripts/run-visual-tests.mjs` runs `-c playwright-e2e.config.ts --project=e2e-<browser>` inside it. Every leg includes screenshot (`*-visual.spec.ts`) specs against browser-specific baselines
- artifacts are per leg: `playwright-ct-report-react-<n>-<browser>` and `playwright-report-react-<n>-<browser>`
- E2E artifacts upload on `always()` and include the entire `playwright-report/` and `test-results/` directories, preserving the HTML report, JSON results, and raw expected/actual/diff PNGs for seven days
- `coverage-contract` only downloads the `-chromium` artifacts, so the contract totals (including the canonical `test-coverage-data` EPD reads) do not change with the extra engines
- `ct-triage-comment.yml` has no matrix: one job reads the summary from every `playwright-ct-report-react-<n>-<browser>` artifact in the run and combines them into a single comment, so new CT legs are picked up without changing it
- the stable summary jobs (`Unit Tests`, `Component Tests`, `E2E Tests`) wait for every leg, so a Firefox or WebKit failure fails the required check
- multi-browser coverage is CI-only: CT legs call `playwright test -c playwright-ct.config.ts --project=…` directly and E2E legs go through the container script, while the local `npm run test:ct` / `test:e2e` scripts run Chromium only
- `react-compatibility` and Stryker stay Chromium-only

## playwright install and apt cache

jobs that need a browser on the runner (`test`, `react-compatibility`) use the local composite action instead of running `playwright install --with-deps`, because the Ubuntu mirror is sometimes very slow:

```yaml
- uses: ./.github/actions/playwright-install
  with:
    browser: ${{ matrix.browser }}
```

- the action caches the downloaded apt `.deb` files; the install itself still runs
- key: `playwright-apt-<ubuntu version>-<browser>-pw<playwright version>-<runner image version>`, with a `restore-keys` fallback that drops the image version
- only `push` runs on `main` save the cache; PRs restore it but never save
- `e2e` runs in the Playwright Docker image and does not use the action
- clear the cache with `gh cache list` / `gh cache delete <key>`

## CT triage pipeline

the component test job produces structured output consumed by downstream automation:

1. `ci.yml` runs CT tests with `--reporter=list,github,html,json,junit`
2. `utils/summarize-playwright-ct.mjs` parses JSON → `playwright-ct-summary.json` + `.md`
3. on failure, summary markdown is appended to `GITHUB_STEP_SUMMARY`
4. artifacts uploaded: report HTML, JSON results, summary JSON/MD
5. `ct-triage-comment.yml` runs via `workflow_run` when CI fails or succeeds, reads every CT leg's summary JSON, and keeps one PR comment up to date:
   - the comment starts with a hidden `<!-- ct-triage-comment state=… -->` marker and is edited in place on later runs instead of posting a new one
   - it lists each leg with a download link to its report artifact, merges the same test across legs, and groups failures by the legs they failed in, inside `<details>` sections that start collapsed above 5 failing or flaky tests
   - a new comment is only created when CI fails with CT failures or flaky tests; once every leg passes, an existing comment is changed to a passing message that lists the legs checked
   - the expected legs come from the run's `Component Tests (React <n>, <browser>)` jobs, so a leg that uploaded no artifact still appears; if that job list can't be fetched, the job stops and leaves the comment unchanged
   - a failure is only labelled as exclusive to some legs ("Only in …", the "Only in this run" column) when every leg has a complete summary; otherwise groups are titled "Seen in …" and the column is hidden
   - a leg whose summary is missing, unreadable, or empty (the fallback written when Playwright produced no results) is shown as "no report" and never counts as passing; when no leg has failing or flaky tests, the comment says which legs have no report, and this only updates an existing comment
   - when CI passes and the PR has no triage comment, the job stops before downloading anything
   - runs for a commit that is no longer the PR head are skipped, and a `concurrency` group queues runs for the same branch so they never edit the comment at once (`cancel-in-progress: false` with `queue: max`, so a re-run of an older CI run can't cancel the current head's running or waiting update; actionlint 1.7.12 doesn't recognize `queue` yet)

## adding a new CI job

1. pin all actions to SHA
2. use `node-version-file: 'package.json'` (not a hardcoded version)
3. use `npm ci` (not `npm install`)
4. upload artifacts with `retention-days` set (7 for reports, 30 for coverage)
5. if job needs results from another job, use `needs:` and `download-artifact`
6. set `timeout-minutes` on the job

## job timeouts

every job in every workflow file sets `timeout-minutes`. without it, GitHub waits up to 360 minutes before failing a hung job.

pick the value from recent successful runs of that job, or of the closest existing job. use about twice the slowest run, rounded up to the next 5 minutes. use at least 10 minutes for a job that runs `npm ci` or only checks another job's result. a matrix job has one timeout, so size it for the slowest leg. write the measured runs and the chosen value in the pull request. raise the limit when a successful run gets close to it.

## environment variables

- `PLAYWRIGHT_JSON_OUTPUT_NAME` — where playwright writes JSON results
- `PLAYWRIGHT_JUNIT_OUTPUT_NAME` — where playwright writes JUnit XML
- `COVERAGE=true` — enables istanbul instrumentation

## permissions

workflows use least-privilege:
- `contents: read` on CI
- `pull-requests: write` only on `ct-triage-comment.yml` (needs to post comments)
- fork PRs can't get write access — that's why `ct-triage-comment.yml` uses `workflow_run`

## workflow_run security boundary (mandatory)

`ct-triage-comment.yml` is a privileged `workflow_run` job. treat everything produced by PR runs as untrusted.
follow GitHub's `workflow_run` untrusted-content guidance as a hard boundary: [Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use#mitigating-the-risks-of-untrusted-code-checkout).

- never checkout PR head code in this workflow
- checkout only trusted default-branch helper files (`utils/ct-triage-comment.mjs` and `package.json`)
- never execute scripts or binaries from downloaded artifacts
- parse artifacts as data only (JSON parse + schema/shape validation)
- escape untrusted artifact content before building the PR comment body
- pass event values to `run:` scripts through `env:`, not inline `${{ }}` expressions (branch names are attacker-controlled)

current implementation expectation:
- `ct-triage-comment.yml` checks out default-branch files only via sparse checkout
- artifact names are untrusted (the PR can change `ci.yml`): only names matching `playwright-ct-report-react-<n>-<browser>` are downloaded or shown, and when a re-run repeats a name the artifact with the highest id is used
- artifacts are downloaded by id and only `test-results/playwright-ct-summary.json` is extracted (`unzip -p`, capped at 5 MB); the rest of the archive is never unpacked
- downloaded summaries, the artifact list, and the expected-legs list (CT job names from the jobs API, filtered to valid report names) are parsed and validated by `utils/ct-triage-comment.mjs`
- comment content is emitted as escaped markdown text only; download links are built from GitHub API ids, never from artifact content
- the existing comment is looked up by its marker among comments written by `github-actions[bot]` only

## testing workflow changes

- use `act` as supplemental workflow validation, not a replacement for the required local checks
- for `workflow_run` triggers, the workflow file must exist on the default branch (main) before it fires
- test on a branch first, then merge the workflow file to main
