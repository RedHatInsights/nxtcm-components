# @redhat-cloud-services/nxtcm-rosa-hcp-wizard

PatternFly wizard component for ROSA HCP cluster creation in ACM and OCM.

## Installation

```bash
npm install @redhat-cloud-services/nxtcm-rosa-hcp-wizard
```

## Prerequisites

### Peer dependencies

See [`peerDependencies` in `package.json`](./package.json) for the full list and required version ranges.

**`monaco-editor` must be `<0.55.0`.** Monaco 0.55 made a breaking change to `editor.createWebWorker()`: it dropped the `moduleId`/`label`/`createData` options and now requires the caller to construct and pass a `Worker` instance directly. `monaco-yaml`'s worker manager (as of `monaco-yaml@5.4.1`/`monaco-worker-manager@2.0.1`) hasn't been updated for this yet, so pairing it with Monaco `>=0.55` doesn't throw — it silently falls back to Monaco's generic in-process worker, which lacks YAML-specific RPC methods.

### Styles

This package requires PatternFly base styles to be loaded by the host application. Import them in your main application entry file (e.g., `index.ts` or `App.tsx`):

```ts
import '@patternfly/react-core/dist/styles/base.css';
import '@patternfly/patternfly/patternfly.css'; // requires the @patternfly/patternfly package
```

If your application serves the PatternFly CSS as a public asset, use that served URL in your HTML.

The package's own stylesheet is imported separately, as shown in [Usage](#usage).

### Monaco worker setup

`monaco-editor` and `monaco-yaml` run language features in web workers. You **must** configure `window.MonacoEnvironment` in your application entry point **before** this wizard is imported or rendered. Omitting this will cause the YAML editor to fail silently or throw at runtime.

```ts
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';
import YamlWorker from 'monaco-yaml/yaml.worker.js?worker';

window.MonacoEnvironment = {
  getWorker(_moduleId: string, label: string): Worker {
    if (label === 'yaml') {
      return new YamlWorker();
    }
    return new EditorWorker();
  },
};
```

Use Vite's `?worker` import syntax. `monaco-yaml`'s worker bundle pulls in `path-browserify`, a plain-CommonJS dependency; `?worker` routes the whole worker module graph through Vite's bundler. You'll also need `path-browserify` in `optimizeDeps.include` in your Vite config so it's pre-bundled correctly:

```ts
export default defineConfig({
  optimizeDeps: {
    include: ['monaco-editor', 'monaco-yaml', 'path-browserify'],
  },
});
```

For webpack, use `new URL('...', import.meta.url)` with `import.meta.webpackHot` worker handling or a dedicated worker loader instead. See the [monaco-yaml worker setup docs](https://github.com/remcohaszing/monaco-yaml#using-monaco-webpack-loader-plugin) for more details.

**You must also point `@monaco-editor/react` at your local `monaco-editor` install.**

```ts
import * as monaco from 'monaco-editor';
import { loader } from '@monaco-editor/react';

loader.config({ monaco });
```

### Resource generator

The wizard requires a `resourceGenerator` prop that implements `YamlResourceGenerator` (renders YAML from form values and validates it). The wizard has no built-in template or schema - consuming applications supply the generator.

`resourceGenerator.resourceSchemas` typically describes several Kubernetes resources rendered as one multi-document YAML string (separated by `---`), with exactly one marked `primary` (only the primary resource's schema is shown in the YAML editor's schema drawer). `validateYaml` is expected to validate **every** resource against its own schema.

To help with that, the package exports a few schema-library-agnostic helpers for splitting a multi-document YAML string and mapping validation errors back to accurate line numbers:

- `splitYamlDocuments(yamlStr)` — splits on `---` separators, returning each document's content plus its starting line number.
- `findLineForPath(content, instancePath)` — resolves a JSON-pointer-style path to a line number within a single document.
- `yamlExceptionToValidationError(error, lineOffset?)` — converts a caught `js-yaml` parse exception into a `ValidationError`.

See `createTemplateBasedGenerator` in the test fixtures for a reference implementation that pairs these with Ajv (one compiled validator per resource `kind`). The fixture isn't published; adapt the pattern to the schema validator your application uses.

## Usage

The example uses a stub generator to show where it plugs in. A real integration must render the resources it will submit and validate each document; returning `[]` unconditionally does not validate anything.

`onSubmit` receives a YAML string, whether it was generated from the form or edited in the YAML editor.

```tsx
import '@redhat-cloud-services/nxtcm-rosa-hcp-wizard/index.css';
import { RosaHCPWizard } from '@redhat-cloud-services/nxtcm-rosa-hcp-wizard';
import type { ROSAHCPWizardData, YamlResourceGenerator } from '@redhat-cloud-services/nxtcm-rosa-hcp-wizard';

const resourceGenerator: YamlResourceGenerator = {
  renderYaml: (formValues) => JSON.stringify(formValues, null, 2),
  validateYaml: () => [],
  resourceSchemas: [],
};

export const CreateClusterWizard = ({ wizardData }: { wizardData: ROSAHCPWizardData }) => (
  <RosaHCPWizard
    title="Create ROSA HCP cluster"
    wizardData={wizardData}
    resourceGenerator={resourceGenerator}
    onSubmit={async (yamlString: string) => {
      // Send yamlString to the host application's cluster creation API.
    }}
    onCancel={() => {
      // host app handles navigation
    }}
  />
);
```

## Localization

`RosaHCPWizard` accepts a `strings` prop for UI copy and validator messages. Omitted keys keep the built-in English defaults. The key catalog, including which sections you can skip when `config.hiddenSteps` hides a step, is in [Localizable strings](./docs/localizable-strings.md).

## Component catalog

- `RosaHCPWizard` - full ROSA HCP cluster creation wizard

An interactive example is available on the [public Storybook](https://redhatinsights.github.io/nxtcm-components/).

## Publishing

This package is published when a GitHub Release is created on `main` with tag `nxtcm-rosa-hcp-wizard-v{version}` matching `package.json`. See the [repository publishing guide](../../docs/publishing.md).
