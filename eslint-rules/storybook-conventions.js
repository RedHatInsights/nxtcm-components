'use strict';

const path = require('node:path');
const publicStories = require('../scripts/storybook-public-stories.cjs');
const { parseStorySource } = require('../scripts/storybook-convention-parser');
const repoRoot = path.resolve(__dirname, '..');

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce public and internal Storybook story conventions',
      recommended: true,
    },
    messages: {
      invalidStory: 'Could not parse Storybook metadata: {{reason}}.',
      missingAutodocs: "Story metadata must include the 'autodocs' tag.",
      missingDefault: "Story file must export a story named 'Default'.",
      publicTitle: 'Public story title must be {{expected}}.',
      publicInternalTag: "Public stories must not include the 'internal' tag.",
      internalTag:
        "Internal stories must include the 'internal' tag. If this is a public story, register it in scripts/storybook-public-stories.cjs.",
      internalTitle: "Internal story title must begin with 'Internal/'.",
      connectedFieldTitle:
        "Wizard field stories in WizFields must begin with 'Internal/Form Elements/Connected Form Elements/'.",
      fieldTitle: "Wizard field stories in Fields must begin with 'Internal/Form Elements/'.",
    },
    schema: [],
  },

  create(context) {
    return {
      Program(node) {
        let story;
        try {
          story = parseStorySource(context.sourceCode.text);
        } catch (error) {
          context.report({
            node,
            messageId: 'invalidStory',
            data: { reason: error.message },
          });
          return;
        }

        const relativePath = path.relative(repoRoot, context.filename).split(path.sep).join('/');
        const expectedPublicTitle = publicStories[relativePath];

        if (!story.tags.includes('autodocs')) {
          context.report({ node, messageId: 'missingAutodocs' });
        }
        if (!story.hasDefaultExport) {
          context.report({ node, messageId: 'missingDefault' });
        }

        if (expectedPublicTitle) {
          if (story.title !== expectedPublicTitle) {
            context.report({
              node,
              messageId: 'publicTitle',
              data: { expected: `'${expectedPublicTitle}'` },
            });
          }
          if (story.tags.includes('internal')) {
            context.report({ node, messageId: 'publicInternalTag' });
          }
          return;
        }

        if (!story.tags.includes('internal')) {
          context.report({ node, messageId: 'internalTag' });
        }
        if (!story.title.startsWith('Internal/')) {
          context.report({ node, messageId: 'internalTitle' });
        }
        if (
          relativePath.includes('/WizFields/') &&
          !story.title.startsWith('Internal/Form Elements/Connected Form Elements/')
        ) {
          context.report({ node, messageId: 'connectedFieldTitle' });
        } else if (
          relativePath.includes('/Fields/') &&
          !story.title.startsWith('Internal/Form Elements/')
        ) {
          context.report({ node, messageId: 'fieldTitle' });
        }
      },
    };
  },
};
