# CI workflows

rules for modifying GitHub Actions workflows in this repo.

Read the [workflow you are changing](../../.github/workflows/). For release and Pages operations, see the [maintainer runbook](../publishing.md).

## action pinning (hard constraint)

all external `uses:` references must pin to a full commit SHA, not a tag or branch. Repo-local actions use a relative path:

```yaml
# correct
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1

# wrong — supply chain risk
- uses: actions/checkout@v4
```

always add a comment with the human-readable version after the SHA.

## contracts to preserve when changing the test matrix

- Keep the stable required check names and make each summary check wait for every leg. See [CI](../../.github/workflows/ci.yml) for the current matrix.
- Keep visual comparisons in every containerized E2E matrix leg, using browser-specific baselines. Preserve E2E report and screenshot artifact uploads on failure so regressions can be diagnosed.
- Keep extra browser legs out of the coverage contract. The canonical `test-coverage-data` artifact is consumed by EPD; do not double-count browser results.
- Coordinate CT job and artifact name changes with the [triage workflow](../../.github/workflows/ct-triage-comment.yml) and its [parser](../../utils/ct-triage-comment.mjs). Missing reports must not count as passing. Keep a single comment per PR and do not let old runs overwrite results for the current head.

## Playwright installation and apt cache

- For native Playwright CI jobs, use the [local install action](../../.github/actions/playwright-install/action.yml) after installing npm dependencies. Pass only the browser the job needs. Containerized E2E jobs already have their browsers and system dependencies; don't use this action there.
- The cache stores downloaded apt packages, not installed dependencies or browser binaries. Keep both installation steps running even on a cache hit.
- Preserve the cache write boundary: PR runs may restore the cache, but only pushes to `main` may save it. Keep the Ubuntu version, browser, and Playwright version in fallback keys; only the runner image version may be omitted.

## adding a new CI job

1. pin external actions to a full commit SHA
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
