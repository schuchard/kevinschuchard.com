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
      '.claude/worktrees/**',
      'node_modules/**',
      'src/routeTree.gen.ts',
      // The Snow Line video: captures, renders, and builds of the rig.
      'tools/snowline-video/{rig/frames,rig/dry,renders,boards,.hyperframes}/**',
      'tools/snowline-video/rig/clips/*/frames/**',
      'tools/snowline-video/features/*/{renders,.hyperframes}/**',
      'tools/snowline-video/rig/{presses,replay}.mjs',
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
  // Snow Line is its own domain in src/snowline, kept ready to move into its
  // own app. core is pure; game is the browser game and knows nothing of the
  // site; embed is the only part that knows the site. The site enters only
  // through '@/snowline'.
  {
    files: ['src/snowline/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/*', '@content/*', '../*', 'react', 'react-dom', '@tanstack/*'],
              message: 'Snow Line core is pure: it imports only other core modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/snowline/game/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/*', '@content/*', '../embed/*', '@tanstack/*', 'posthog-js'],
              message:
                'The Snow Line game knows nothing of the site: it imports core, React, and its own files. The embed passes in what it needs.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**'],
    ignores: ['src/snowline/**', 'src/routeTree.gen.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/snowline/*', '**/snowline/*'],
              message: "The site uses Snow Line only through '@/snowline'.",
            },
          ],
        },
      ],
    },
  },
  prettier
)
