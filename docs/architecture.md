# Architecture

How the codebase is organized, why it's split the way it is, and how the pieces connect.

---

## Monorepo structure

```text
nxtcm-components/
├── packages/
│   ├── nxtcm-dashboard/          @redhat-cloud-services/nxtcm-dashboard
│   ├── nxtcm-rosa-hcp-wizard/    @redhat-cloud-services/nxtcm-rosa-hcp-wizard
├── .storybook/                    Storybook 9 config (covers all packages)
├── playwright/                    CT + E2E infrastructure
└── utils/                         CI helper scripts
```

The repo uses **npm workspaces** (declared in root `package.json` → `workspaces`). Current workspace members are `nxtcm-dashboard` and `nxtcm-rosa-hcp-wizard`.

### Why separate packages?

Dashboard widgets and the ROSA wizard serve different consumer apps with different release cadences. Splitting them means:

- consumers install only what they need (`@redhat-cloud-services/nxtcm-dashboard` or `@redhat-cloud-services/nxtcm-rosa-hcp-wizard`)
- each package can be versioned and published independently

---

## Design principles

Components in this repo follow these principles:

1. **Shared foundation**: built on PatternFly components, tokens, and layouts to stay consistent with ACM and OCM.
2. **Flexible but opinionated**: generic enough for both ACM and OCM, but specific enough to provide value beyond raw PatternFly components.
3. **Host-owned data**: components never make HTTP calls; consuming apps fetch data and pass it in through props.
4. **Tested and documented**: components are covered by Playwright component tests (plus Vitest where logic warrants it) and public components have Storybook stories.
5. **Accessible**: follow WCAG accessibility standards.
6. **TypeScript first**: typed public APIs with exported prop interfaces.

## Technology stack

- **React 18** and **TypeScript**
- **PatternFly 6**: Red Hat's open source design system
- **Vite**: library builds and dev server; `unplugin-dts` for bundled type declarations
- **Storybook 9**: component documentation and visual review
- **Vitest** + **React Testing Library**: unit tests
- **Playwright**: component tests (CT) and E2E tests; **Stryker** for local mutation testing
- **ESLint** + **Prettier**: linting (React, TypeScript, a11y rules) and formatting
- **Husky** + **lint-staged**: pre-commit checks on staged files
- **SASS**: component styles

---

## Build system

The two workspace packages (dashboard, wizard) are built with **one shared `vite.config.ts`**. npm runs each workspace's build script from its package directory, which determines the entry point and output directory.

### npm workspaces in this repo

Current workspaces from root `package.json`:

- `packages/nxtcm-dashboard`
- `packages/nxtcm-rosa-hcp-wizard`

Running `npm ci` at the repo root installs dependencies once and wires workspace package links so package imports resolve locally across the monorepo.

Run workspace-scoped scripts from the repo root with `-w`:

```bash
npm run build -w @redhat-cloud-services/nxtcm-dashboard
npm run build -w @redhat-cloud-services/nxtcm-rosa-hcp-wizard
```

Why this setup exists:

- shared tooling/config at root (lint, type-check, Playwright, Storybook, Vite)
- independent package outputs and release boundaries for dashboard and wizard

### How it works

```text
vite.config.ts reads:
  - libRoot   = process.cwd()        (the package directory)
  - libEntry  = <libRoot>/src/index.ts
  - libOutDir = <libRoot>/dist/
```

Each package's build script points at the shared config:

```bash
# packages/nxtcm-dashboard/package.json → scripts.build
rm -rf dist && vite build --config ../../vite.config.ts

# packages/nxtcm-rosa-hcp-wizard/package.json → scripts.build
npm run type-check && rm -rf dist && vite build --config ../../vite.config.ts
```

The root `npm run build` runs the two workspace builds in sequence:

```bash
npm run build -w @redhat-cloud-services/nxtcm-dashboard && npm run build -w @redhat-cloud-services/nxtcm-rosa-hcp-wizard
```

`npm run build` intentionally runs only the two workspace package builds.

### Output per package

Each build produces:

| file | format | purpose |
|------|--------|---------|
| `dist/index.mjs` | ESM | entry selected by `exports.import` and `module` |
| `dist/index.cjs` | CommonJS | entry selected by `exports.require` and `main` |
| `dist/index.css` | CSS | component styles |
| `dist/index.d.mts` | ESM types | bundled declarations selected by `exports.import.types` |
| `dist/index.d.cts` | CommonJS types | bundled declarations selected by `exports.require.types` |
| `dist/index.d.ts` | types fallback | bundled declarations selected by the top-level `types` field |

JavaScript source maps are emitted alongside both module formats. The CSS subpath exports in each package manifest continue to resolve to `dist/index.css`.

### What gets externalized

The shared config externalizes `react` and `react-dom` (including their subpaths), `@patternfly/*`, `js-yaml`, `yaml`, `monaco-editor`, and `monaco-yaml`. React's `jsx-runtime` and `jsx-dev-runtime` therefore resolve from the consuming application's React installation.

The `fullySpecifiedPatternFlyImports` build plugin rewrites external PatternFly component, layout, icon, and chart paths to explicit JavaScript filenames. ES output uses PatternFly's `dist/esm` files; CommonJS output uses its `dist/js` files. This allows strict ES-module resolution without a consumer webpack override for these imports.

Rollup's `interop: 'auto'` unwraps default exports from CommonJS dependencies such as PatternFly icons, so the CommonJS output renders the icon component rather than its module object.

Each workspace's `peerDependencies` declares its own consumer requirements. Monaco is a peer dependency of the wizard package only. See the [dashboard manifest](../packages/nxtcm-dashboard/package.json) and [wizard manifest](../packages/nxtcm-rosa-hcp-wizard/package.json) for the complete contracts.

### React 18 and 19 compatibility

Both packages support React and React DOM `^18.2.0 || ^19.0.0`. Each package is built once; the host provides the matching React, React DOM, and JSX runtime. The `.mjs` and `.cjs` outputs are module formats, not separate React-version builds. Components must use APIs available in both supported React majors.

Development uses React 19. The peer-version check requires development ranges to be a subset of supported peer ranges, and every workspace to cover the root peer contract.

Run `npm run build && npm run test:react-compat` to check the published artifacts. The compatibility check packs each package once, installs those same tarballs into isolated React 18.2.0 and 19.0.0 consumers, checks both import/require declarations against matching React type majors, and renders and interacts with both packages in Chromium using ESM and CommonJS. It also rejects bundled React sources and missing export targets. The check needs npm registry access and Playwright Chromium (`npx playwright install chromium`).

The consumer type checks use bundler resolution and `skipLibCheck`, matching this repo: they validate exported component usage with each React type major rather than checking third-party declaration internals. CI downloads the existing build artifacts for this check, so it exercises the same library build on both runtimes. The regular component and E2E suites use the development runtime. ACM integration must additionally verify that its shared dependency configuration supplies one matching host runtime on both OCP versions.

### TypeScript compilation

Each package has its own `tsconfig.json` that extends the root. During build, Vite owns `dist/`:

1. Vite emits `dist/index.mjs`, `dist/index.cjs`, and `dist/index.css`.
2. `unplugin-dts` (`bundleTypes: true`) bundles public declarations and emits `index.d.ts`, `index.d.mts`, and `index.d.cts` through its `outDirs` configuration.

Both package builds run `npm run type-check` (`tsc --noEmit`) before Vite.

The root `tsconfig.json` includes all workspace packages for IDE type-checking and `npm run type-check`, but each package's tsconfig scopes its own sources.

### Path aliases

Package aliases are consistent across all tools:

| alias | resolves to |
|-------|-------------|
| `@redhat-cloud-services/nxtcm-dashboard` | `packages/nxtcm-dashboard/src` |
| `@redhat-cloud-services/nxtcm-rosa-hcp-wizard` | `packages/nxtcm-rosa-hcp-wizard/src` |

The `@/` alias is **not consistent** across tools:

| tool | `@` / `@/` resolves to |
|------|------------------------|
| `vite.config.ts` | `./` (repo root) |
| `tsconfig.json` | `./` (repo root) |
| `.storybook/main.ts` | `src/` |
| `playwright/vite.config.ts` | `./` (repo root) |
| `vitest.config.ts` | `./` (repo root, via `vite.config.ts`) |

Because of this inconsistency, prefer the package aliases above for new code. Imports like `@/packages/...` can resolve in Vite/TypeScript/Vitest/Playwright but fail in Storybook where `@/` resolves to `src/`.

---

## Scope of this document

This doc is intentionally narrow. It covers the mechanics shared across packages: build plumbing, alias behavior, and CI/test orchestration.

It does not try to re-explain package internals (component structure, field contracts, feature behavior). That detail belongs in package docs and overlays.

---

## Testing strategy

This repo is a component library, so the main signal should come from **unit tests** (logic) and **component tests** (rendering and interaction). We keep a small E2E slice here for smoke coverage, but full user journeys belong in consumer repos (ACM console and OCM portal), where routing, API wiring, and auth actually live.

Storybook is the shared visual dev/review surface. It is the quickest way to validate states and catch visual regressions before integration.

### What runs in CI

Main CI runs lint, type-check, unit tests, CT, E2E, build, and storybook in parallel. Unit tests, CT, and E2E each run the full suite across both workspaces on a React 18/19 matrix with fail-fast disabled; CT and E2E also run on Firefox and WebKit for React 19 only, with one runner per engine (CT legs install only that engine; E2E legs run in the pinned Playwright container). After `npm ci`, `scripts/setup-react-version.mjs` installs matching React runtime and type majors without modifying the manifests or lockfile, then verifies runtime versions and shared resolution from the root and both workspaces. The separate `test:react-compat` job still validates the published packages.

Test artifacts have a `-react-18` or `-react-19` suffix, and CT/E2E report artifacts add the browser (for example `playwright-ct-report-react-19-firefox`). `coverage-contract` waits for all unit/CT/E2E jobs, then assembles `test-coverage-data.json` separately for each React version. It uploads `test-coverage-data-react-18` and `test-coverage-data-react-19`; React 19 also supplies the unchanged `test-coverage-data` artifact consumed by EPD, avoiding double-counting. CT triage runs as one job that reads every CT leg's summary and keeps a single PR comment up to date, merging failures across legs and linking each leg's report artifact. As a `workflow_run` workflow, triage uses trusted default-branch helpers, so its changes take effect after merge.

Additional workflows:

| workflow | trigger | purpose |
|----------|---------|---------|
| `ct-triage-comment.yml` | `workflow_run` after CI completes (failure or success + PR) | keeps one CT failure summary comment up to date on the PR |
| `publish-package.yml` | release published | publishes workspace packages to npm |
| `deploy-storybook.yml` | push to main, after publish, manual | deploys combined Storybook to GitHub Pages (`/` = release, `/next/` = preview) |
| `check-links.yml` | schedule + manual | validates external links and reports failures |

---

## Storybook

Storybook 9 (`@storybook/react-vite`) is the shared component docs and visual QA surface for this repo.

- audience: package contributors and reviewers validating behavior before integration
- source: co-located stories in workspace packages (`packages/*/src/**/*.stories.tsx`)
- visibility gating: Storybook tags separate public vs internal components:
  - **Public**: stories for components re-exported in `packages/*/src/index.ts` use `tags: ['autodocs']` and titles under `Components/Dashboard/` or `Wizards/`. Included in all environments (local dev, static build, GitHub Pages).
  - **Internal**: stories for internal subcomponents use `tags: ['autodocs', 'internal']` and titles under `Internal/`. Local `npm run storybook` shows them in the sidebar. `storybook build` (CI and GitHub Pages) hides them from the sidebar and docs via `excludeFromSidebar` and `excludeFromDocsStories`. They remain in `index.json`, and a direct URL still opens them.
  - Assert script `npm run storybook:assert-public` validates that all required public components are present in the static build index in CI.
- aliases: see [Path aliases](#path-aliases) above for the per-tool breakdown; prefer the package aliases for cross-package imports
