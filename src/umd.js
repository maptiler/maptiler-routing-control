/**
 * Entry point of the UMD build only: everything in one script, under the one global `maptilerRouting`.
 *
 * Plain JS on purpose: the UMD build has no types, so entry points exporting types of the same name - harmless
 * here - must not fail type checking. Values of the same name are caught by `test/entry-points.test.ts`.
 */

export * from "./index.js";

export * from "./directions/index.js";
