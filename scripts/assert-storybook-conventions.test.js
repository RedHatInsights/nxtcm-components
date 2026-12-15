const fs = require('node:fs');
const path = require('node:path');
const { parseStorySource } = require('./storybook-convention-parser');

describe('Storybook convention parser fixtures', () => {
  it('parses valid inline export default meta', () => {
    const code = `
      export default {
        title: 'Components/Dashboard/Sample',
        tags: ['autodocs'],
      };
      export const Default = {};
    `;
    const parsed = parseStorySource(code);
    expect(parsed.title).toBe('Components/Dashboard/Sample');
    expect(parsed.tags).toEqual(['autodocs']);
    expect(parsed.hasDefaultExport).toBe(true);
  });

  it('parses const meta exported as default', () => {
    const code = `
      const meta = {
        title: 'Internal/Form Elements/TextInput',
        tags: ['autodocs', 'internal'],
      };
      export default meta;
      export const Default: Story = {};
      export const Another = {};
    `;
    const parsed = parseStorySource(code);
    expect(parsed.title).toBe('Internal/Form Elements/TextInput');
    expect(parsed.tags).toEqual(['autodocs', 'internal']);
    expect(parsed.hasDefaultExport).toBe(true);
  });

  it('detects re-exported Default', () => {
    const code = `
      const meta = {
        title: 'Components/Dashboard/Sample',
        tags: ['autodocs'],
      };
      export default meta;
      const Success = {};
      export { Success as Default };
    `;
    const parsed = parseStorySource(code);
    expect(parsed.hasDefaultExport).toBe(true);
  });

  it('parses non-TSX story formats (JavaScript / JSX / MJS)', () => {
    const jsCode = `
      const meta = {
        title: 'Components/Dashboard/JsWidget',
        tags: ['autodocs'],
      };
      export default meta;
      export const Default = {
        render: () => <div>JS Story</div>
      };
    `;
    const parsed = parseStorySource(jsCode);
    expect(parsed.title).toBe('Components/Dashboard/JsWidget');
    expect(parsed.tags).toEqual(['autodocs']);
    expect(parsed.hasDefaultExport).toBe(true);
  });

  it('throws when title is missing in meta', () => {
    const code = `
      const meta = {
        tags: ['autodocs'],
      };
      export default meta;
      export const Default = {};
    `;
    expect(() => parseStorySource(code)).toThrow('CSF meta is missing a title property');
  });

  it('throws when CSF meta object cannot be found', () => {
    const code = `
      export const Default = {};
    `;
    expect(() => parseStorySource(code)).toThrow('Could not find CSF meta object');
  });
});

describe('Storybook repository story locations', () => {
  const rootDir = path.resolve(__dirname, '..');

  const allStoryFiles = fs
    .globSync('**/*.stories.{js,jsx,mjs,ts,tsx}', {
      cwd: rootDir,
      exclude: (p) =>
        p.includes('node_modules') || p.includes('dist') || p.includes('storybook-static'),
    })
    .map((p) => p.replace(/\\/g, '/'));

  it('ensures no stories exist outside packages/', () => {
    const invalidFiles = allStoryFiles.filter(
      (f) =>
        !f.startsWith('packages/nxtcm-dashboard/src/') &&
        !f.startsWith('packages/nxtcm-rosa-hcp-wizard/src/')
    );
    expect(invalidFiles).toEqual([]);
  });
});
