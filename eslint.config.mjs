import { library } from "@handijitcom/config/eslint";

export default [
  ...library({
    rootDir: import.meta.dirname,
    ignores: ["babel.config.js", "jest.config.js"],
  }),
];
