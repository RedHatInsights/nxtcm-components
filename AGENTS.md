# AGENTS.md

repo context for ai coding agents. this file is intentionally thin: routing + repo-wide constraints only.

## what is this repo?

npm workspaces monorepo of shared react component libraries for Red Hat ACM (Advanced Cluster Management) and OCM (OpenShift Cluster Manager) console UIs.

## hard constraints

1. never make http calls from components. consuming apps own backend communication.
2. before writing or reviewing code, load the matching doc from the [task routing](#task-routing) list. do not skip this step.
3. follow the [development workflow](docs/agent-rules/development-workflow.md) and its [validation guidance](docs/agent-rules/development-workflow.md#mandatory-validation-checklist).

## layering model

- this root file = workspace routing + repo-wide rules.
- `docs/agent-rules/*.md` = task-type guidance, indexed by [task routing](#task-routing).
- `packages/nxtcm-dashboard/AGENTS.md` = dashboard-only domain behavior.
- `packages/nxtcm-rosa-hcp-wizard/AGENTS.md` = wizard-only domain behavior.
- folder-level `AGENTS.md` files (e.g. `packages/nxtcm-rosa-hcp-wizard/src/Steps/YamlEditor/AGENTS.md`) = component/feature-specific overrides; load when working in that directory.

load the matching package overlay when the task is package-specific. load the folder overlay when one exists in the directory you are editing.

## where to add code

- `@redhat-cloud-services/nxtcm-dashboard` — `packages/nxtcm-dashboard/src/`
- `@redhat-cloud-services/nxtcm-rosa-hcp-wizard` — `packages/nxtcm-rosa-hcp-wizard/src/`

## path aliases

- `@redhat-cloud-services/nxtcm-dashboard` → `packages/nxtcm-dashboard/src`
- `@redhat-cloud-services/nxtcm-rosa-hcp-wizard` → `packages/nxtcm-rosa-hcp-wizard/src`
- prefer workspace package aliases for cross-package imports. `@/` points at the repo root in TypeScript and most tooling, but at `src/` in Storybook. See [architecture](docs/architecture.md#path-aliases).

## documentation

- **Leave docs and agent guidance unchanged by default.** Do not create or edit docs just to record what you did. Put implementation summaries, test results, investigations, and follow-ups in the PR or issue.
- **Update human-facing docs only when asked, or when your change makes existing instructions wrong or leaves readers without information they need to use, contribute to, or release the project.** Update the smallest relevant section. Use package READMEs for consumer setup, Storybook for interactive examples, `CONTRIBUTING.md` for onboarding, and `docs/` for design decisions, runbooks, and manual QA. If no existing page fits, propose a new one before creating it.
- **Do not add or change agent rules unless explicitly asked.** A one-off workaround, a pattern you followed, or a mistake you fixed is not a new repo rule. If your change makes a path, link, or command in an existing rule stale, update it in the same PR when there’s a clear replacement that preserves what the rule requires. If there’s no clear replacement, flag it for review. When asked to change guidance, put repo-wide rules here, task rules in `docs/agent-rules/`, and local exceptions in the nearest scoped `AGENTS.md`.
- **Document each fact once.** Search existing docs before writing. Link to code, tests, or config for exact details instead of copying prop tables, CI matrices, or test inventories. Use prose or diagrams to explain a decision, a constraint, how pieces fit together, or where to make a change.

## task routing

- ui component work: `docs/agent-rules/ui-component.md`
- playwright CT: `docs/agent-rules/playwright-ct.md`
- playwright E2E: `docs/agent-rules/playwright-e2e.md`
- monaco / yaml editor tests: `packages/nxtcm-rosa-hcp-wizard/src/Steps/YamlEditor/AGENTS.md`
- tests failing / coverage not working: `docs/agent-rules/test-verification.md`
- storybook: `docs/agent-rules/storybook.md`
- ci/workflow: `docs/agent-rules/ci-workflows.md`
- typescript: `docs/agent-rules/typescript.md`
