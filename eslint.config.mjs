import next from "eslint-config-next/core-web-vitals";
export default [
  ...next,
  { ignores: ["preview-build/**", ".next/**"] },
  { rules: { "@next/next/no-html-link-for-pages": "off" } },
];
