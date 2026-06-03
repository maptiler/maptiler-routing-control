// @ts-nocheck

import tseslint from "typescript-eslint";
import baseConfig from "../eslint.config.js";

/** @type import("typescript-eslint").ConfigArray */
const config = tseslint.config(baseConfig, {
  rules: {
    "@typescript-eslint/no-unsafe-argument": "off",
    "@typescript-eslint/no-unsafe-assignment": "off",
  },
});

export default config;
