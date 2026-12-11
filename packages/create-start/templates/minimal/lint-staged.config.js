//  @ts-check

/** @type {import('lint-staged').Configuration} */
const config = {
  "src/**/*.{js,jsx,ts,tsx,json,md,css}": "prettier --write",
  "src/**/*.{js,jsx,ts,tsx}": "eslint --fix",
  // A function, so the staged files are not appended: given file names, tsc
  // ignores tsconfig.json and checks them on its defaults.
  "src/**/*.{ts,tsx}": () => "tsc --noEmit",
};

export default config;
