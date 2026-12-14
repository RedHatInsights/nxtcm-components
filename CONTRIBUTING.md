# Contributing

how to set up the repo, make changes, and get them merged.

for architecture details (monorepo structure, build system, testing strategy), see [docs/architecture.md](docs/architecture.md).

## Guidelines

we welcome contributions! please follow these guidelines:

1. **Fork the repository** and create a feature branch
2. **Follow coding standards**: Pre-commit hooks will automatically check your code
3. **Write tests**: Add unit tests for new components or features
4. **Update documentation**: Add or update Storybook stories
5. **Fill out the PR template**: Provide clear description and testing steps
6. **Request reviews**: Tag appropriate team members

each step is covered in more detail in the sections below.

---

## Setup

### Prerequisites

- Node.js (version in `package.json` → `engines.node`)
- npm (comes with Node)
- Git
- [GitHub CLI](https://cli.github.com/) (`gh`) — used for opening PRs from the command line

### Clone and install

```bash
git clone git@github.com:RedHatInsights/nxtcm-components.git
cd nxtcm-components
npm ci
```

`npm ci` installs root dependencies and workspace packages (`packages/nxtcm-dashboard`, `packages/nxtcm-rosa-hcp-wizard`).

### Verify everything works

run all five checks before starting any work:

```bash
npm run lint            # eslint — check only, no auto-fix
npm run type-check      # tsc --noEmit
npm run test:all        # vitest + playwright CT
npm run build           # builds both workspace packages
npm run prettier:check  # formatting — CI enforces this
```

if all five pass, you're good to go.

---

## Where to put new code

| what you're building                   | where it goes                         |
| -------------------------------------- | ------------------------------------- |
| dashboard widget (card, chart, panel)  | `packages/nxtcm-dashboard/src/`       |
| ROSA wizard step, field, or validation | `packages/nxtcm-rosa-hcp-wizard/src/` |

new features go into the workspace packages. the root `src/` is legacy and currently empty, do not target it for new work.

### File structure

every component gets its own directory with co-located files:

```text
ComponentName/
  ComponentName.tsx              # the component
  ComponentName.stories.tsx      # storybook story (CSF3)
  ComponentName.spec.tsx         # playwright CT test
  ComponentName.gallery.tsx       # gallery, providers, mock data
  ComponentName.test.ts          # vitest unit test (if logic warrants it)
  index.ts                       # barrel export
```

don't scatter test files, galleries, or Storybook stories into separate directories. everything about a component lives together.

---

## Making changes

### Coding standards

- **TypeScript** for all new code — avoid `any`, use `unknown` if the type isn't known
- **functional components** only — no class-based React
- **explicit prop interfaces** with JSDoc — export them alongside the component
- **no HTTP calls from components** — consuming apps own all API communication
- **PatternFly 6** — use PF components, tokens, and layouts. don't invent custom UI when PF has it

import order: React → third-party → internal utilities → relative imports → CSS/assets.

### Commit messages

keep it short and human. one line, lowercase, no conventional-commit prefixes:

```bash
# good
git commit -m "handle stream cancellation in state manager"
git commit -m "add cluster name validation hook"

# avoid
git commit -m "feat: add validation hook"
git commit -m "This commit adds a new validation hook for cluster names"
```

skip formal bodies unless something really needs a sentence of context.

### Pre-commit hooks

the `.husky/pre-commit` hook runs two steps in order before every commit (installed automatically by `npm ci`):

1. `npx lint-staged` runs eslint and prettier on staged files only.
2. `npm run type-check` runs `tsc --noEmit` across the whole workspace, not just staged files.

if either step fails, the commit is blocked. if the hook is missing, run `npm run prepare`. to reproduce a failure, run `npx lint-staged` against your staged files (it may reformat them) or run `npm run type-check` for workspace-wide type errors. see [`.husky/pre-commit`](.husky/pre-commit) and the `lint-staged` settings in [`package.json`](package.json) for the exact commands.

---

## Testing

### Test layers

| layer          | command            | what it tests                                      |
| -------------- | ------------------ | -------------------------------------------------- |
| vitest (unit)  | `npm test`         | pure functions, hooks, utilities, validation logic |
| playwright CT  | `npm run test:ct`  | component rendering, interactions, visual states   |
| playwright E2E | `npm run test:e2e` | full app integration flows                         |
| unit + CT      | `npm run test:all` | runs vitest + playwright CT (does not include E2E) |

the Playwright CT/E2E commands above run Chromium only. to run the same CT/E2E specs on Firefox or WebKit, see [Browser coverage](#browser-coverage).

### Documentation links

Download the archive for your operating system and architecture from the [lychee 0.24.2 release](https://github.com/lycheeverse/lychee/releases/tag/lychee-v0.24.2). Extract it and add the directory containing the `lychee` executable to your `PATH`. Check that `lychee --version` prints `lychee 0.24.2`, then run `npm run check:links` from the repository root. CI installs the same version from its checksum-pinned release archive.

- `npm run check:links -- --since origin/main` reproduces PR scope for committed changes. It checks local links and anchors across all Markdown, MDX and documentation HTML files, so renaming a heading also checks its incoming links. External checks cover changed documents and package sources, including static URL literals and the wizard’s resolved link catalog. Test fixtures and test application entry pages are outside the documentation inventory.
- Manual and Monday runs check all external destinations. Broken links fail CI. The job summary lists each source and failure reason. Redirects include their hop statuses and final URL. Review temporary or sign-in redirects before changing a link. Full-run failures also go to Slack.
- The checker uses GET with a 20-second request timeout and a maximum of eight redirect hops. Lychee retries transient transport errors up to twice. For HTTP 408, 429 and 5xx responses, the adapter retries failed destinations after one and two seconds. Host-specific settings, URL remaps, and example-host exclusions are documented in [lychee.toml](lychee.toml).

### Running specific tests

```bash
# single vitest test file
npm test -- path/to/file.test.ts

# single CT spec
npm run test:ct -- path/to/Component.spec.tsx

# CT with UI mode (interactive debugging)
npm run test:ct:watch

# single CT spec on Firefox or WebKit (install the engines first: npx playwright install)
npm run test:ct:firefox -- path/to/Component.spec.tsx
npm run test:ct:webkit -- path/to/Component.spec.tsx

# all CT or E2E specs on all three engines
npm run test:ct:all-browsers
npm run test:e2e:all-browsers
```

### Browser coverage

CT and E2E specs must pass on Chromium, Firefox and WebKit (Safari's engine). **CI runs the other two engines
on React 19; local commands run Chromium only**, so everyday runs stay fast. Each suite has one Playwright
project per engine, named `<suite>-<engine>` (`components-chromium`, `components-firefox`,
`components-webkit`, `e2e-chromium`, `e2e-firefox`, `e2e-webkit`). Each suite has its own config,
`playwright-ct.config.ts` or `playwright-e2e.config.ts`, which starts only that suite's server.

| command                                                         | runs                   |
| --------------------------------------------------------------- | ---------------------- |
| `npm run test:ct`, `npm run test:e2e`                           | Chromium (the default) |
| `npm run test:ct:firefox`, `npm run test:e2e:firefox`           | Firefox                |
| `npm run test:ct:webkit`, `npm run test:e2e:webkit`             | WebKit                 |
| `npm run test:ct:all-browsers`, `npm run test:e2e:all-browsers` | all three engines      |

`npm run test:all`, `npm run test:all:quiet` and `npm run allthethings` are Chromium only. If CI fails on
Firefox or WebKit, reproduce it locally with the matching `:firefox` / `:webkit` script.

```bash
# install the engines locally (needed for the Firefox / WebKit scripts)
npx playwright install                      # all engines
npx playwright install firefox webkit      # only the ones you are missing

# one engine and one spec
npm run test:ct:webkit -- path/to/Component.spec.tsx

# both suites on one engine
npm run test:ct:webkit && npm run test:e2e:webkit
```

The scripts already pass a `--project`, and Playwright combines repeated `--project` flags, so
`npm run test:ct -- --project=components-firefox` will **not** narrow the run to Firefox (it runs Chromium
too). Use the engine scripts above, or `npx playwright test -c <suite config> --project=<suite>-<engine>`.
There is no default `playwright.config.ts`, so direct `npx playwright test` calls must pass `-c`; without a
`--project`, they run all three engines of that suite. Mutation testing (Stryker) only runs on Chromium.

### Test guidelines

- use **role-based selectors** (`getByRole`, `getByLabel`, `getByText`) — never CSS class selectors
- put mock data and provider wrappers in named `*.gallery.tsx` gallery exports, not inline
- test behavior, not implementation details
- cover: happy path, loading state, error state, empty state, user interactions

### Visual comparisons

Screenshot baselines are shared across host operating systems. Generate and compare them
inside the pinned Linux/amd64 Playwright container so browser binaries, fonts, and rendering
match CI. Native runs can render differently, even with the same viewport.

Native `npm run test:e2e` and `npm run test:e2e:coverage` runs exclude `*-visual.spec.ts`
files. Use the container commands below for screenshot comparisons. The container runner
enables these specs for both visual-only runs and the full E2E suite (`--all`).

Start Docker or rootless Podman, then run:

```bash
npm run test:visual                 # compare all 17 visual scenarios (Chromium)
npm run test:visual:update          # regenerate intentional changes
npm run test:e2e:container          # all E2E tests, including screenshots
PLAYWRIGHT_BROWSER=firefox npm run test:visual
PLAYWRIGHT_BROWSER=webkit npm run test:visual
PLAYWRIGHT_BROWSER=firefox npm run test:visual:update
PLAYWRIGHT_BROWSER=webkit npm run test:visual:update
```

The runner prefers Docker and falls back to Podman. Set `CONTAINER_ENGINE=podman` or
`CONTAINER_ENGINE=docker` to select one explicitly. On ARM hosts it runs the amd64 image
through the container runtime's emulation support; on Apple Silicon this must be Rosetta
(see [Apple Silicon (macOS)](#apple-silicon-macos)).

Dependencies are installed inside the image; host `node_modules` is not used or changed.
Baselines remain in the spec's `*-snapshots/` directory, using `-e2e-chromium.png`,
`-e2e-firefox.png`, and `-e2e-webkit.png` names without OS suffixes. Each browser compares
the same 17 scenarios against its own baselines. Reports and expected/actual/diff PNGs are written to `playwright-report/`
and `test-results/`. Comparison runs mount the baselines read-only. CI never creates
or updates them; commit regenerated images after reviewing the changes.

CI runs Chromium on React 18 and 19, plus Firefox and WebKit on React 19. Every matrix
leg includes visual comparisons and must pass the required E2E check. To reproduce a matrix run:

```bash
PLAYWRIGHT_REACT_VERSION=18 npm run test:e2e:container
PLAYWRIGHT_REACT_VERSION=19 npm run test:e2e:container
PLAYWRIGHT_REACT_VERSION=19 PLAYWRIGHT_BROWSER=firefox npm run test:e2e:container
PLAYWRIGHT_REACT_VERSION=19 PLAYWRIGHT_BROWSER=webkit npm run test:e2e:container
```

After a CI failure, open the run's **Artifacts** section and download
`playwright-report-react-<version>-<browser>`. It contains the HTML report in
`playwright-report/` and the raw expected, actual, and diff PNGs under `test-results/`.
Artifacts are uploaded even when tests fail and are retained for seven days. Open
the extracted HTML report with `npx playwright show-report <path>/playwright-report`.

The image already includes all three engines. Set `PLAYWRIGHT_BROWSER=firefox` or `webkit` (default
`chromium`) to run the E2E specs on another engine in it, as the CI matrix legs do:

```bash
PLAYWRIGHT_BROWSER=firefox npm run test:e2e:container
```

The image pins Node and Playwright in `playwright/visual.Dockerfile`. When upgrading
Playwright, update its image version to match `package-lock.json` and regenerate the
baselines in the new image. No extra browser installation is needed inside the container.

#### Apple Silicon (macOS)

The amd64 image must run under **Rosetta**. Under plain QEMU emulation Chromium crashes
at launch (`qemu: uncaught target signal 5`, `GPU process isn't usable`) and every test
fails with `browser.newContext: Target page, context or browser has been closed`.

- **Docker Desktop:** enable _Settings → General → Use Rosetta for x86_64/amd64 emulation_.
- **Podman:** the default `libkrun` machine does not support Rosetta. Use `applehv`:

  ```toml
  # ~/.config/containers/containers.conf
  [machine]
  provider = "applehv"
  rosetta = true
  ```

  ```bash
  podman machine init --cpus 6 --memory 8192 visual-rosetta
  podman machine start visual-rosetta
  podman machine inspect visual-rosetta | grep Rosetta   # expect "Rosetta": true
  podman system connection default visual-rosetta        # if the runner can't find an engine
  ```

  Rosetta is only attached when a machine is created, so recreate existing machines.
  Use the rootless connection, not `*-root`.

### Mutation testing (Stryker)

stryker runs on top of playwright CT specs to measure test effectiveness. not part of CI — run locally on demand:

```bash
npm run test:stryker -- path/to/Component.tsx
```

pass the **component** `.tsx` file, not the `.spec.tsx`. see [docs/mutation-testing.md](docs/mutation-testing.md) for how it works, reports, concurrency, and runtime expectations.

### Testing changes in a host app

to try unreleased changes inside a consuming app (ACM console, uhc-portal), build the package and link it:

```bash
# in this repo
npm run build -w @redhat-cloud-services/nxtcm-dashboard
cd packages/nxtcm-dashboard && npm link

# in the consuming app
npm link @redhat-cloud-services/nxtcm-dashboard
```

swap in `nxtcm-rosa-hcp-wizard` for the wizard package. rebuild after each change.

---

## Storybook

### Running

```bash
npm run storybook          # dev server on port 6006
npm run build-storybook    # static build
```

storybook is published on github pages at two paths:

- **[Released docs](https://redhatinsights.github.io/nxtcm-components/)** (`/`) — built from the latest npm release tag. Updates after successful `Publish Package` workflow.
- **[Preview docs](https://redhatinsights.github.io/nxtcm-components/next/)** (`/next/`) — built from `main` HEAD. Updates on every push to `main`. Labeled as unreleased.

both paths are deployed atomically as one combined site so neither overwrites the other. see [docs/publishing.md](docs/publishing.md) for full deployment details.

### Writing stories

use CSF3 format (the only format used here):

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MyComponent } from './MyComponent';

const meta: Meta<typeof MyComponent> = {
  title: 'Components/Dashboard/MyComponent',
  component: MyComponent,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<typeof MyComponent>;

export const Default: Story = {
  args: { title: 'Example' },
};
```

### Public vs internal visibility & title conventions

| Kind | Package / Type | Title pattern | Tags | Visibility |
| --- | --- | --- | --- | --- |
| **Public** (exported from package `index.ts`) | dashboard widgets | `Components/Dashboard/<Name>` | `['autodocs']` | Local dev, static build, GitHub Pages |
| **Public** | full wizard | `Wizards/RosaHCPWizard` | `['autodocs']` | Local dev, static build, GitHub Pages |
| **Internal** | wizard base fields | `Internal/Form Elements/<Name>` | `['autodocs', 'internal']` | Local sidebar; hidden on build/Pages (direct URL opens) |
| **Internal** | wizard connected fields | `Internal/Form Elements/Connected Form Elements/<Name>` | `['autodocs', 'internal']` | Local sidebar; hidden on build/Pages (direct URL opens) |
| **Internal** | dashboard subcomponents | `Internal/Dashboard/<Name>` | `['autodocs', 'internal']` | Local sidebar; hidden on build/Pages (direct URL opens) |

Every story file must export a `Default` story. Add `Loading`, `Error`, and `Empty` stories for components that handle those states. Non-UI elements (hooks, schemas, utilities, contexts) never get stories.

### Verification

after writing a story, open it in the browser and verify it renders in both light and dark mode. check that controls work and the autodocs page generates correctly.

```bash
npm run build-storybook:internal  # static build with internal stories in sidebar (debug only)
npm run storybook:assert-public   # assert static build index contains all required public stories
```

---

## Pull requests

### Before opening a PR

run all six checks and make sure they pass:

```bash
npm run lint
npm run type-check
npm run test:all        # vitest + CT (not E2E)
npm run test:e2e        # E2E separately
npm run build
npm run prettier:check  # formatting
```

there's also the kitchen-sink script that runs prettier fix, lint fix, type-check, vitest, and CT in one go:

```bash
npm run allthethings
```

### Opening the PR

use the [PR template](.github/pull_request_template.md) — it will auto-populate when you create the PR. fill in all sections; don't delete the template or replace it with your own format.

```bash
git push -u origin HEAD
gh pr create --base main
```

### What happens after you push

CI runs automatically (lint, type-check, unit tests, CT, E2E, build, storybook). results show up in the PR Checks tab. CT and E2E run on Chromium for React 18 and 19, and also on Firefox and WebKit for React 19 (see [Browser coverage](#browser-coverage)).

the CT triage pipeline classifies any Playwright CT failures and posts a structured comment on the PR with categories and fix suggestions.

### Code review

PRs need approval before merging. reviewers are assigned via [CODEOWNERS](CODEOWNERS). the review process is documented in [.github/REVIEW_PROCESS.md](.github/REVIEW_PROCESS.md).

### Dependency updates (Renovate)

Renovate is enabled and automatically opens PRs for minor/patch dependency updates. Major version bumps are disabled. PatternFly and React packages are grouped into single PRs. If you see a Renovate PR, review the changelog and CI results before merging.

config is in `renovate.json`. for manual dependency changes, always use `npm ci` (not `npm install`) in CI.

---

## Building

```bash
# build both workspace packages
npm run build

# build a specific package
npm run build -w @redhat-cloud-services/nxtcm-dashboard
npm run build -w @redhat-cloud-services/nxtcm-rosa-hcp-wizard
```

Both packages use the shared `vite.config.ts`, which selects the entry point and output directory from the workspace's working directory. Each package emits ES modules, CommonJS, CSS, and declarations for both module formats. See [docs/architecture.md](docs/architecture.md) for details on the build system.

---

## Configuration files

| file | purpose |
| --- | --- |
| `eslint.config.mjs` | ESLint flat config (React, TypeScript, accessibility rules) |
| `.prettierrc` / `.prettierignore` | Prettier formatting rules and excluded files |
| `.husky/pre-commit` + `package.json` → `lint-staged` | pre-commit hook: runs `npx lint-staged` (ESLint/Prettier on staged files), then `npm run type-check` (full `tsc --noEmit`). either failing blocks the commit |
| `tsconfig.json` | root TypeScript config (each package extends it) |
| `vite.config.ts` | shared library build config for both packages |
| `vite.e2e.config.ts` | Vite dev server used by the E2E tests |
| `vitest.config.ts` | Vite-based unit test setup |
| `playwright-ct.config.ts` | Playwright component tests (gallery server on port 3100) |
| `playwright-e2e.config.ts` | Playwright E2E tests (E2E app server on port 3200) |
| `playwright/shared-config.ts` | settings both Playwright configs share (CI retries, workers, reporter) |
| `playwright/browsers.ts` | browser engines (Chromium, Firefox, WebKit) used to generate the per-engine Playwright projects |
| `stryker.config.mjs` | Stryker mutation testing |
| `.storybook/` | Storybook configuration |
| `renovate.json` | Renovate dependency update rules |
| `.github/workflows/` | CI, publishing, and Storybook deployment workflows |

---

## Releasing

packages are published to npm from GitHub Releases on `main`. see [docs/publishing.md](docs/publishing.md) for the tag format and maintainer checklist.

---

## AI-assisted development

this repo includes a root [AGENTS.md](AGENTS.md) for AI coding agents (Cursor, Claude Code, OpenCode, and similar tools). it covers:

- routing to task-specific rulebooks in `docs/agent-rules/`
- pointers to package overlays (`packages/*/AGENTS.md`) for domain-specific behavior
- repo-wide constraints that always apply

if you're using an AI tool, it will pick up `AGENTS.md` automatically. keep routing accurate when conventions change so agents load the right context.

---

## Quick reference

| task                              | command                                                         |
| --------------------------------- | --------------------------------------------------------------- |
| install deps                      | `npm ci`                                                        |
| lint                              | `npm run lint`                                                  |
| lint fix                          | `npm run lint:fix`                                              |
| type-check                        | `npm run type-check`                                            |
| vitest unit tests                 | `npm test`                                                      |
| playwright CT                     | `npm run test:ct`                                               |
| playwright E2E                    | `npm run test:e2e`                                              |
| playwright CT (Firefox / WebKit)  | `npm run test:ct:firefox`, `npm run test:ct:webkit`             |
| playwright E2E (Firefox / WebKit) | `npm run test:e2e:firefox`, `npm run test:e2e:webkit`           |
| CT / E2E on all engines           | `npm run test:ct:all-browsers`, `npm run test:e2e:all-browsers` |
| unit + CT tests                   | `npm run test:all`                                              |
| storybook                         | `npm run storybook`                                             |
| build all packages                | `npm run build`                                                 |
| build dashboard                   | `npm run build -w @redhat-cloud-services/nxtcm-dashboard`       |
| build wizard                      | `npm run build -w @redhat-cloud-services/nxtcm-rosa-hcp-wizard` |
| prettier check                    | `npm run prettier:check`                                        |
| prettier fix                      | `npm run prettier:fix`                                          |
| mutation testing                  | `npm run test:stryker -- path/to/Component.tsx`                 |
| mutation report                   | `npm run test:stryker:report -- path/to/Component.tsx`          |
| fix everything                    | `npm run allthethings`                                          |
