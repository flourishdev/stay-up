import tseslint from "typescript-eslint";

export default [
  { ignores: ["**/dist/", "test-results/", "playwright-report/"] },
  ...tseslint.configs.recommended,
  {
    // Supplied artwork generators are reference material, not application
    // modules; preserve their original CommonJS style and helper functions.
    files: ["art/concepts/**/*.js"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
];
