'use strict';

const path = require('node:path');
const { RuleTester } = require('eslint');
const rule = require('./storybook-conventions');

const repoRoot = path.resolve(__dirname, '..');
const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const filename = (relativePath) => path.join(repoRoot, relativePath);

ruleTester.run('storybook-conventions', rule, {
  valid: [
    {
      filename: filename('packages/nxtcm-dashboard/src/Dashboard.stories.tsx'),
      code: `export default { title: 'Components/Dashboard/Dashboard', tags: ['autodocs'] };\nexport const Default = {};`,
    },
    {
      filename: filename(
        'packages/nxtcm-rosa-hcp-wizard/src/components/Fields/Example.stories.tsx'
      ),
      code: `export default { title: 'Internal/Form Elements/Example', tags: ['autodocs', 'internal'] };\nexport const Default = {};`,
    },
    {
      filename: filename(
        'packages/nxtcm-rosa-hcp-wizard/src/components/WizFields/Example.stories.tsx'
      ),
      code: `export default { title: 'Internal/Form Elements/Connected Form Elements/Example', tags: ['autodocs', 'internal'] };\nexport const Default = {};`,
    },
  ],
  invalid: [
    {
      filename: filename('packages/nxtcm-dashboard/src/Dashboard.stories.tsx'),
      code: `export default { title: 'Components/Dashboard/Wrong', tags: ['autodocs', 'internal'] };\nexport const Default = {};`,
      errors: [{ messageId: 'publicTitle' }, { messageId: 'publicInternalTag' }],
    },
    {
      filename: filename('packages/nxtcm-dashboard/src/Example.stories.tsx'),
      code: `export default { title: 'Internal/Example', tags: ['internal'] };\nexport const Other = {};`,
      errors: [{ messageId: 'missingAutodocs' }, { messageId: 'missingDefault' }],
    },
    {
      filename: filename('packages/nxtcm-rosa-hcp-wizard/src/components/Example.stories.tsx'),
      code: `export default { title: 'Example', tags: ['autodocs'] };\nexport const Default = {};`,
      errors: [{ messageId: 'internalTag' }, { messageId: 'internalTitle' }],
    },
    {
      filename: filename(
        'packages/nxtcm-rosa-hcp-wizard/src/components/WizFields/Example.stories.tsx'
      ),
      code: `export default { title: 'Internal/Form Elements/Example', tags: ['autodocs', 'internal'] };\nexport const Default = {};`,
      errors: [{ messageId: 'connectedFieldTitle' }],
    },
    {
      filename: filename(
        'packages/nxtcm-rosa-hcp-wizard/src/components/WizFields/Example.stories.tsx'
      ),
      code: `export default { title: 'Example', tags: ['autodocs'] };\nexport const Default = {};`,
      errors: [
        { messageId: 'internalTag' },
        { messageId: 'internalTitle' },
        { messageId: 'connectedFieldTitle' },
      ],
    },
  ],
});
