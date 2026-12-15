# @redhat-cloud-services/nxtcm-dashboard

PatternFly dashboard widget components for ACM and OCM console home views.

## Installation

```bash
npm install @redhat-cloud-services/nxtcm-dashboard
```

## Prerequisites

### Peer dependencies

This package expects these dependencies to be provided by the consuming application (see [`peerDependencies` in `package.json`](./package.json) for the required version ranges):

- `react`
- `react-dom`
- `@patternfly/react-core`
- `@patternfly/react-icons`
- `@patternfly/react-table`
- `@patternfly/react-charts`
- `@patternfly/widgetized-dashboard`

### Styles

This package requires PatternFly base styles to be loaded by the host application. Import them in your main application entry file (e.g., `index.ts` or `App.tsx`):

```ts
import '@patternfly/react-core/dist/styles/base.css';
import '@patternfly/patternfly/patternfly.css'; // requires the @patternfly/patternfly package
```

If your application serves the PatternFly CSS as a public asset, use that served URL in your HTML.

The package's own stylesheet is imported separately, as shown in [Usage](#usage).

## Usage

```tsx
import '@redhat-cloud-services/nxtcm-dashboard/index.css';
import { TotalClusters, AdvisorSeverity } from '@redhat-cloud-services/nxtcm-dashboard';

export const DashboardSummary = () => (
  <>
    <TotalClusters data={{ total: 67 }} />
    <AdvisorSeverity severity={{ critical: 3, important: 8, moderate: 12, low: 20 }} />
  </>
);
```

## Component catalog

Browse **Components / Dashboard** in the [public Storybook](https://redhatinsights.github.io/nxtcm-components/) for the composed dashboard and individual widget examples.

## Publishing

This package is published when a GitHub Release is created on `main` with tag `nxtcm-dashboard-v{version}` matching `package.json`. See the [repository publishing guide](../../docs/publishing.md).
