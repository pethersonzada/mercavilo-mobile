import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '**/*.cjs',
      'node_modules/**',
      '.expo/**',
      'coverage/**',
      'dist/**',
      'android/**',
      'ios/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['**/*.{ts,tsx}'], rules: { 'no-undef': 'off' } },
  prettier,
);
