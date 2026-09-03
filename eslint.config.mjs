import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

// Flat config: eslint-config-next ships flat-config entry points directly,
// so no FlatCompat translation is needed (FlatCompat + eslintrc validator
// crashes with "Converting circular structure to JSON").
const eslintConfig = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", ".agents/**"] },
  ...coreWebVitals,
  ...typescript,
];

export default eslintConfig;
