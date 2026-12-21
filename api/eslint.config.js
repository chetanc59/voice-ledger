import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

export default defineConfig([
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Data access lives only in src/repositories. Everything else goes through them.
    files: ['src/**/*.ts'],
    ignores: ['src/repositories/**', 'src/db/**', 'src/generated/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)db/prisma([.]js)?$',
              message: 'Only src/repositories may use the Prisma client.',
            },
            {
              regex: '(^|/)generated/prisma(/.*)?$',
              allowTypeImports: true,
              message: 'Only src/repositories may use the Prisma client.',
            },
            {
              group: ['@prisma/client', '@prisma/client/*', 'pg'],
              message: 'Only src/repositories may access the database.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  globalIgnores(['dist/**', 'src/generated/**', 'coverage/**']),
]);
