import { resolve } from "node:path";
import { defineConfig } from "vitepress";
import { geoTracePlugin } from "../../src/markdown/container";
import { defineGeoConfig } from "../../src/config/defineGeoConfig";

export default defineConfig({
  // GitHub Pages serves project sites from /<repo>/
  base: process.env.BASE_PATH ?? "/",
  markdown: {
    config(md) {
      geoTracePlugin(md, {
        srcRoot: resolve(import.meta.dirname, "../public"),
        geoConfig: defineGeoConfig({
          traceStyle: {
            lineColor: "#1a7f37",
            lineWeight: 3,
            fillOpacity: 0.2,
            dark: { lineColor: "#4dd964", fillOpacity: 0.3 },
          },
        }),
      });
    },
  },
});
