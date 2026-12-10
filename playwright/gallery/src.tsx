import React, { type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';

import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';
import YamlWorker from 'monaco-yaml/yaml.worker.js?worker';

import '@patternfly/react-core/dist/styles/base.css';

type GalleryProps = Record<string, unknown>;
type GalleryComponent = ComponentType<GalleryProps>;
type GalleryModule = Record<string, unknown>;
// Playwright's mount fixture sends `story`; preserve its request key at this boundary.
type PlaywrightMountRequest = { story: string; props?: GalleryProps };

const modules = import.meta.glob<GalleryModule>([
  '../../packages/*/src/**/*.gallery.tsx',
  './*.gallery.tsx',
]);
const galleries = new Map<string, () => Promise<GalleryModule>>();

for (const [modulePath, loadModule] of Object.entries(modules)) {
  if (modulePath.startsWith('./')) {
    galleries.set(`gallery/${modulePath.slice(2, -'.gallery.tsx'.length)}`, loadModule);
    continue;
  }
  const match = modulePath.match(/^\.\.\/\.\.\/packages\/([^/]+)\/src\/(.+)\.gallery\.tsx$/);
  if (!match) continue;
  const [, workspace, galleryPath] = match;
  galleries.set(`${workspace}/${galleryPath}`, loadModule);
}

let root: Root | undefined;
const renderErrors: unknown[] = [];
function initializeStrykerActiveMutant(): void {
  const activeMutant = import.meta.env.STRYKER_ACTIVE_MUTANT as string | undefined;
  if (!activeMutant) return;
  const scope = globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
    __stryker__?: { activeMutant?: string };
  };
  scope.process = scope.process ?? { env: {} };
  scope.process.env = scope.process.env ?? {};
  scope.process.env.__STRYKER_ACTIVE_MUTANT__ = activeMutant;
  scope.__stryker__ = scope.__stryker__ ?? {};
  scope.__stryker__.activeMutant = activeMutant;
}

window.MonacoEnvironment = {
  getWorker(_moduleId: string, label: string): Worker {
    return label === 'yaml' ? new YamlWorker() : new EditorWorker();
  },
};
loader.config({ monaco });
initializeStrykerActiveMutant();

async function mount({ story: gallery, props = {} }: PlaywrightMountRequest): Promise<void> {
  const separator = gallery.lastIndexOf('/');
  if (separator < 1 || separator === gallery.length - 1) {
    throw new Error(`Invalid gallery ID "${gallery}". Expected <workspace>/<path>/<export>.`);
  }
  const moduleId = gallery.slice(0, separator);
  const exportName = gallery.slice(separator + 1);
  const loadModule = galleries.get(moduleId);
  if (!loadModule) {
    throw new Error(`Unknown gallery ID "${gallery}" (module "${moduleId}" was not discovered).`);
  }
  const galleryModule = await loadModule();
  const GalleryExport = galleryModule[exportName];
  if (typeof GalleryExport !== 'function') {
    throw new Error(`Gallery "${gallery}" does not identify a component function export.`);
  }
  const container = document.querySelector<HTMLElement>('#root');
  if (!container) throw new Error('Gallery root element #root is missing.');
  root =
    root ??
    createRoot(container, {
      onUncaughtError(error: unknown): void {
        renderErrors.push(error);
      },
    });
  renderErrors.length = 0;
  try {
    const browserProps = props;
    flushSync(() =>
      root?.render(React.createElement(GalleryExport as GalleryComponent, browserProps))
    );
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (renderErrors.length > 0) throw renderErrors[0];
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to render gallery "${gallery}": ${message}`);
  }
}

async function unmount(): Promise<void> {
  root?.unmount();
  root = undefined;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

Object.assign(window, { mount, unmount });

declare global {
  interface Window {
    MonacoEnvironment: { getWorker(moduleId: string, label: string): Worker };
    mount(request: PlaywrightMountRequest): Promise<void>;
    unmount(): Promise<void>;
  }
}
