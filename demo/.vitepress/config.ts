import { resolve } from "node:path";
import { defineConfig } from "vitepress";
import { geoTracePlugin } from "../../src/markdown/container";

export default defineConfig({
  markdown: {
    config(md) {
      geoTracePlugin(md, { srcRoot: resolve(import.meta.dirname, "../public") });
    },
  },
});
