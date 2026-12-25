import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/dist-ssr/**",
      "**/dev-dist/**",
      "**/build/**",
      "**/node_modules/**",
      "**/src/generated/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    // Enforce repository boundary: only repositories/prisma/ and packages/db/ may import Prisma.
    files: ["apps/api/src/**/*.ts"],
    ignores: ["apps/api/src/repositories/prisma/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@prisma/*", "**/generated/prisma*"],
              message: "Prisma imports are restricted to packages/db and repositories/prisma/.",
            },
            {
              group: ["**/repositories/prisma/*"],
              message: "Only repositories/index.ts may import from repositories/prisma/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/api/src/repositories/index.ts"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    // Enforce frontend feature isolation: features must not import from each other.
    files: ["apps/web/src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*", "../../*/features/*", "../features/*"],
              message: "Frontend features must not import from other features; use components/, lib/, or @smartscorers/shared.",
            },
          ],
        },
      ],
    },
  },
);
