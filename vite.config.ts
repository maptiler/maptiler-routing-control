import process from "node:process";
import { defineConfig, transformWithEsbuild } from "vite";
import dts from "vite-plugin-dts";
import { externalizeDeps } from "vite-plugin-externalize-deps";

const mode = process.env.MODE;
if (mode !== undefined && mode !== "umd" && mode !== "esm-cdn") throw new Error(`Mode "${mode}" is not valid for build!`);

const umd = mode === "umd";
const esmCdn = mode === "esm-cdn";
const bundled = umd || esmCdn;

/**
 * The package's entry points, each served under its own subpath (see `exports` in package.json). The ES builds
 * take them together, so what they share lands in a common chunk and every element is defined once. UMD cannot be
 * split that way, and gets one bundle of everything instead - see `src/umd.js`.
 */
const entries = {
  shared: "src/index.ts",
  directions: "src/directions/index.ts",
};

export default defineConfig({
  plugins: [
    externalizeDeps({ deps: !bundled }),
    !bundled && dts({ include: ["src"], exclude: ["src/umd.js"] }),
    esmCdn && {
      name: "minify-esm-cdn",
      renderChunk: {
        order: "post",
        async handler(code, chunk) {
          const result = await transformWithEsbuild(code, chunk.fileName, { minify: true, format: "esm", sourcemap: true });
          return { code: result.code, map: result.map };
        },
      },
    },
  ],
  publicDir: false,
  build: {
    sourcemap: true,
    emptyOutDir: false,
    lib: {
      fileName: (_, entryName) => (umd ? "maptiler-routing-control.umd.js" : esmCdn ? `${entryName}.cdn.mjs` : `${entryName}.mjs`),
      cssFileName: "style",
      entry: umd ? "src/umd.js" : entries,
      name: "maptilerRouting",
    },
    rollupOptions: {
      output: [
        umd
          ? {
              name: "maptilerRouting",
              format: "umd",

              // Provide global variables to use in the UMD build for externalized deps
              globals: {
                "@maptiler/sdk": "maptilersdk",
                "@maptiler/geocoding-control/maptilersdk": "maptilerGeocoder",
              },
            }
          : {
              format: "es",
              chunkFileNames: esmCdn ? "chunks/[hash].cdn.mjs" : "chunks/[hash].mjs",
            },
      ],
    },
  },
});
