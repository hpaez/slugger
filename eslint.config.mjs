import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import jsdoc from 'eslint-plugin-jsdoc';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      'node_modules',
      '.wrangler',
      '**/*.js',
      '!public/**/*.js',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  prettier,
  {
    languageOptions: {
      globals: globals.serviceworker,
      parserOptions: {
        projectService: { allowDefaultProject: ['eslint.config.mjs'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      'vars-on-top': 'error',
      'no-console': ['warn', { allow: ['error', 'warn'] }],
      'no-await-in-loop': 'error',
      'curly': ['error', 'all'],
      'eqeqeq': ['error', 'always'],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { jsdoc },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          require: { FunctionDeclaration: true },
          contexts: [
            'TSInterfaceDeclaration',
            'TSTypeAliasDeclaration',
            'TSEnumDeclaration',
            'TSPropertySignature:not(TSTypeParameterInstantiation TSPropertySignature)',
            'TSMethodSignature',
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/infrastructure/persistence/d1/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSNullKeyword, Literal[raw="null"]',
          message:
            'Use an optional property or undefined; null is only for the D1 adapter.',
        },
      ],
    },
  },
  {
    files: ['public/**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    plugins: { jsdoc },
    languageOptions: { globals: globals.browser, sourceType: 'script' },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
      'jsdoc/require-jsdoc': [
        'error',
        { require: { FunctionDeclaration: true } },
      ],
    },
  },
  {
    files: ['{tests,scripts}/**/*.{ts,mts}'],
    languageOptions: { globals: globals.node },
  },
);
