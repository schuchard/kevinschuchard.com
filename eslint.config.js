import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import prettier from 'eslint-config-prettier'
import globals from 'globals'

export default tseslint.config(
  {
    ignores: [
      '.output/**',
      '.nitro/**',
      '.vercel/**',
      '.content-collections/**',
      'node_modules/**',
      'src/routeTree.gen.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  // Hairline is its own domain in src/hairline, kept ready to move into its
  // own app. core is pure; game is the browser game and knows nothing of the
  // site; embed is the only part that knows the site. The site enters only
  // through '@/hairline'.
  {
    files: ['src/hairline/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/*', '@content/*', '../*', 'react', 'react-dom', '@tanstack/*'],
              message: 'Hairline core is pure: it imports only other core modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/hairline/game/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/*', '@content/*', '../embed/*', '@tanstack/*', 'posthog-js'],
              message:
                'The Hairline game knows nothing of the site: it imports core, React, and its own files. The embed passes in what it needs.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**'],
    ignores: ['src/hairline/**', 'src/routeTree.gen.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/hairline/*', '**/hairline/*'],
              message: "The site uses Hairline only through '@/hairline'.",
            },
          ],
        },
      ],
    },
  },
  prettier
)
