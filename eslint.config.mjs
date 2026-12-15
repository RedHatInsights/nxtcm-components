import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import importPlugin from 'eslint-plugin-import';
import eslintConfigPrettier from 'eslint-config-prettier';
import eslintPluginPrettier from 'eslint-plugin-prettier/recommended';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import playwright from 'eslint-plugin-playwright';
import storybook from 'eslint-plugin-storybook';
import globals from 'globals';
import enforceFieldNameConstants from './eslint-rules/enforce-field-name-constants.js';
import storybookConventions from './eslint-rules/storybook-conventions.js';

const localPlugin = {
  rules: {
    'enforce-field-name-constants': enforceFieldNameConstants,
    'storybook-conventions': storybookConventions,
  },
};

export default [
  // Global ignores
  {
    ignores: [
      '**/node_modules/',
      '**/dist/',
      '**/build/',
      '**/coverage/',
      '*.config.js',
      '*.config.ts',
      // CLI targets do not override global ignores; allow the root test configs through.
      '!playwright*.config.ts',
      '!vite.e2e.config.ts',
    ],
  },

  // Base configs
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  importPlugin.flatConfigs.recommended,
  importPlugin.flatConfigs.typescript,

  // React
  react.configs.flat.recommended,

  // React hooks
  reactHooks.configs.flat.recommended,

  // JSX accessibility
  jsxA11y.flatConfigs.recommended,

  // Storybook config
  ...storybook.configs['flat/recommended'],

  // Playwright recommended for component and E2E specs
  {
    ...playwright.configs['flat/recommended'],
    files: ['**/*.spec.tsx', 'playwright/e2e/**/*.spec.ts'],
  },

  // Prettier (must be last to override conflicting rules)
  eslintConfigPrettier,
  eslintPluginPrettier,

  // Language options + settings (applies to all files)
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
      // jsx-a11y checks DOM elements. Map a component only when it always
      // renders one host element or one control. Skip components whose
      // element changes (AlertActionLink, Button, Flex, PageSection, Divider) and composite
      // widgets (Alert, Drawer, Select, SelectList, SelectGroup, Pagination, FormGroup). FormGroupLabelHelp
      // keeps its button role inside PatternFly. Radio and PfRadio render
      // input type="radio", which this map cannot record.
      'jsx-a11y': {
        components: {
          ActionList: 'div',
          ActionListGroup: 'div',
          ActionListItem: 'div',
          AssociateNewAccountLink: 'button',
          Badge: 'span',
          DescriptionList: 'dl',
          DescriptionListDescription: 'dd',
          DescriptionListGroup: 'div',
          DescriptionListTerm: 'dt',
          DrawerActions: 'div',
          DrawerContentBody: 'div',
          DrawerHead: 'div',
          DrawerPanelBody: 'div',
          EmptyState: 'div',
          EmptyStateActions: 'div',
          EmptyStateBody: 'div',
          EmptyStateFooter: 'div',
          Form: 'form',
          FormHelperText: 'div',
          FormSection: 'section',
          Icon: 'span',
          InputGroup: 'div',
          InputGroupItem: 'div',
          ModalBody: 'div',
          ModalFooter: 'footer',
          Panel: 'div',
          PanelHeader: 'div',
          PanelMain: 'div',
          PanelMainBody: 'div',
          PfCheckbox: 'input',
          PfTextInput: 'input',
          SecurityGroupsRefreshButton: 'button',
          Skeleton: 'div',
          Spinner: 'svg',
          Tbody: 'tbody',
          TextInputGroup: 'div',
          TextInputGroupUtilities: 'div',
          Thead: 'thead',
          Tr: 'tr',
          WizardFooterWrapper: 'footer',
        },
      },
    },
  },

  // Custom rules
  {
    plugins: {
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            // React first
            ['^react(?:-dom)?(?:/|\\u0000?$)'],
            // External packages
            ['^@?\\w'],
            // Workspace and source aliases
            ['^@redhat-cloud-services/nxtcm-(dashboard|rosa-hcp-wizard)', '^@/'],
            // Parent and local imports
            ['^\\.'],
            // CSS and SCSS last
            ['^.+\\.s?css$'],
            // Other side-effect imports
            ['^\\u0000'],
          ],
        },
      ],
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/display-name': 'warn',
      'no-console': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      '@typescript-eslint/require-await': 'warn',
      // @typescript-eslint/ban-types was removed in typescript-eslint v8
      // and replaced by three separate rules. Preserving the original
      // "warn" severity on each replacement.
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-unsafe-function-type': 'warn',
      '@typescript-eslint/no-wrapper-object-types': 'warn',
      // Module aliases are resolved by the TypeScript and Vite toolchains.
      // TypeScript/Vite aliases are causing issues
      'import/no-unresolved': 'off',
      // Disabling because of too many issues. They will be addressed separately by FCN-724
      'import/no-named-as-default': 'off',
    },
  },

  // Stories override
  {
    files: ['**/*.stories.tsx', '**/*.stories.ts'],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/require-await': 'off',
    },
  },

  // Playwright gallery stories use named function exports, not Storybook CSF defaults.
  {
    files: ['**/*.story.tsx', '**/*.story.ts'],
    rules: {
      'storybook/default-exports': 'off',
    },
  },

  // Test files override
  {
    files: ['**/*.test.tsx', '**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },

  // Specs may deliberately split value and type imports because Playwright CT
  // transform requires harness imports to be separate from consts
  {
    files: ['**/*.spec.tsx'],
    rules: {
      'import/no-duplicates': 'off',
    },
  },

  // Root Playwright infrastructure runs in Node and is part of the lint/type-check surface.
  {
    files: ['playwright/**/*.{ts,tsx}', 'playwright*.config.ts', 'vite.e2e.config.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'react-hooks/rules-of-hooks': 'off',
    },
  },

  // Playwright overrides
  {
    files: ['**/*.spec.tsx', 'playwright/e2e/**/*.spec.ts'],
    rules: {
      // These helpers internally call expect()
      'playwright/expect-expect': [
        'error',
        {
          assertFunctionNames: [
            'checkAccessibility',
            'checkPageAccessibility',
            'expectDisplay',
            'expectFocusIndicator',
            'expectFooterReachable',
            'expectNoHorizontalOverflow',
            'expectReachable',
            'expectWizardNavError',
            'expectWizardNavNoError',
          ],
        },
      ],
      // Tests are intentionally skipped when needed (e.g. upstream PF issues)
      'playwright/no-skipped-test': 'off',
    },
  },

  // Wizard: enforce FIELD_NAME constants instead of magic strings
  {
    files: [
      'packages/nxtcm-rosa-hcp-wizard/src/**/*.ts',
      'packages/nxtcm-rosa-hcp-wizard/src/**/*.tsx',
    ],
    ignores: [
      '**/*.test.ts',
      '**/*.test.tsx',
      '**/*.spec.tsx',
      '**/*.spec.ts',
      '**/*.spec-helpers.ts',
      '**/*.spec-helpers.tsx',
      '**/*.fixtures.ts',
      '**/*.fixtures.tsx',
      '**/*.test-data.ts',
      '**/*.test-data.tsx',
      '**/*.stories.ts',
      '**/*.stories.tsx',
    ],
    plugins: {
      local: localPlugin,
    },
    rules: {
      'local/enforce-field-name-constants': 'error',
    },
  },

  // Enforce the repository Storybook contract on story source files.
  {
    files: ['packages/**/*.stories.{js,jsx,mjs,ts,tsx}'],
    plugins: {
      local: localPlugin,
    },
    rules: {
      'local/storybook-conventions': 'error',
    },
  },

  // Dashboard and Wizard: prevent self-imports + restrict PatternFly to dynamic paths
  {
    files: [
      'packages/nxtcm-dashboard/src/**/*.ts',
      'packages/nxtcm-dashboard/src/**/*.tsx',
      'packages/nxtcm-rosa-hcp-wizard/src/**/*.ts',
      'packages/nxtcm-rosa-hcp-wizard/src/**/*.tsx',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@patternfly/react-core',
              message:
                "Please use `import [component] from '@patternfly/react-core/dist/dynamic/components/[component]'` instead.",
            },
            {
              name: '@patternfly/react-table',
              message:
                "Please use `import [component] from '@patternfly/react-table/dist/dynamic/components/[component]'` instead.",
            },
            {
              name: '@patternfly/react-icons',
              message:
                "Please use `import [icon] from '@patternfly/react-icons/dist/dynamic/icons/[icon]'` instead.",
            },
          ],
          patterns: [
            '@redhat-cloud-services/nxtcm-dashboard',
            '@redhat-cloud-services/nxtcm-dashboard/*',
            '@redhat-cloud-services/nxtcm-rosa-hcp-wizard',
            '@redhat-cloud-services/nxtcm-rosa-hcp-wizard/*',
            '!@patternfly/react-core/*',
            '!@patternfly/react-table/*',
            '!@patternfly/react-icons/*',
          ],
        },
      ],
    },
  },
];
