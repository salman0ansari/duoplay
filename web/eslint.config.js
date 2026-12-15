import ts from "typescript-eslint";
export default [
  ...ts.configs.recommended.map((config) => ({
    ...config,
    files: ["**/*.{ts,tsx}"],
  })),
];
