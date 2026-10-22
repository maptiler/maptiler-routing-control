import process from "node:process";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";
import { externalizeDeps } from "vite-plugin-externalize-deps";

const umd = process.env.MODE === "umd";

export default defineConfig({
  plugins: [externalizeDeps({ deps: !umd }), umd ? undefined : dts({ include: ["src"] })],
  publicDir: "public",
  build: {
    sourcemap: true,
    emptyOutDir: false,
    lib: {
      fileName: () => (umd ? "maptiler-routing-control.umd.js" : "maptiler-routing-control.mjs"),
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
              },
            }
          : {
              format: "es",
            },
      ],
    },
  },
});
