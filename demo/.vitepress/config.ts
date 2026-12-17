import { resolve } from "node:path";
import { defineConfig } from "vitepress";
import { geoTracePlugin } from "../../src/markdown/container";

export default defineConfig({
  // GitHub Pages serves project sites from /<repo>/
  base: process.env.BASE_PATH ?? "/",
  markdown: {
    config(md) {
      geoTracePlugin(md, { srcRoot: resolve(import.meta.dirname, "../public") });
    },
  },
});
