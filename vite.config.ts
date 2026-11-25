import process from "node:process";
import { defineConfig, transformWithEsbuild } from "vite";
import dts from "vite-plugin-dts";
import { externalizeDeps } from "vite-plugin-externalize-deps";

const mode = process.env.MODE;
if (mode !== undefined && mode !== "umd" && mode !== "esm-cdn") throw new Error(`Mode "${mode}" is not valid for build!`);

const umd = mode === "umd";
const esmCdn = mode === "esm-cdn";
const bundled = umd || esmCdn;

export default defineConfig({
  plugins: [
    externalizeDeps({ deps: !bundled }),
    !bundled && dts({ include: ["src"] }),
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
      fileName: () => (umd ? "maptiler-routing-control.umd.js" : esmCdn ? "maptiler-routing-control.cdn.mjs" : "maptiler-routing-control.mjs"),
      cssFileName: "maptiler-routing-control",
      entry: "src/index.ts",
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
            },
      ],
    },
  },
});
