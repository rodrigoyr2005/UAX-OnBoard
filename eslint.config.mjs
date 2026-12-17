import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  // eslint-config-next already registers the jsx-a11y plugin; we enable its full recommended rule set.
  { rules: { ...jsxA11y.flatConfigs.recommended.rules, "@typescript-eslint/no-explicit-any": "error" } },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "docs/test-results/**",
      "deliverables/**",
      "next-env.d.ts",
    ],
  },
];

export default config;
