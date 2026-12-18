# Development Workflow

Practical rules for day-to-day development: validation, targeted test runs, PR creation.

## Mandatory Validation Checklist

For code changes, run the agent validation commands from the repo root before reporting the work ready:

```bash
npm run build
npm run lint
npm run test:all:quiet
npm run test:e2e
```

Use `test:all:quiet` rather than `test:all` to reduce Playwright log noise in the agent's context. It still runs Vitest, ESLint rule tests, and Chromium component tests. E2E runs separately.

For prose-only Markdown changes, review the diff and verify affected links and anchors. Skip local build, lint, and application tests. For executable docs or references checked by tests, run the relevant check instead. This does not change what CI runs.

Report what actually ran and what did not; don't claim a skipped check passed.

### Critical: Failure Ownership Rule

**Any validation failure after your changes is YOUR responsibility, regardless of which files fail.**

Don't assume failures are "pre-existing" because you didn't modify those files. Your changes break files you didn't touch (changed props break consumers, removed exports break importers, type changes break dependents).

**Don't assume a failure predates the change.** To verify, run the relevant failing check on the PR's base branch under the same conditions, without disturbing local work.

Base passes + your branch fails → you broke it, fix it. Base also fails → document in Jira before proceeding.

**Never open a PR with failing CI.**

---

### Targeted runs (fast iteration)

Use [targeted runs](../../CONTRIBUTING.md#running-specific-tests) while iterating. For an engine-specific failure, use the matching [browser command](../../CONTRIBUTING.md#browser-coverage).

---

## PRs rules

Follow [Opening the PR](../../CONTRIBUTING.md#opening-the-pr) for the template and title convention.
