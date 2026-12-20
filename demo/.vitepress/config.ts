import { resolve } from "node:path";
import { defineConfig } from "vitepress";
import { loadEnv } from "vite";
import { geoTracePlugin } from "../../src/markdown/container";
import { defineGeoConfig } from "../../src/config/defineGeoConfig";
import { Provider } from "../../src/config/provider";

// Load .env files into process.env (environment variables take precedence).
Object.assign(process.env, loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), ""));

export default defineConfig({
  // GitHub Pages serves project sites from /<repo>/
  base: process.env.BASE_PATH ?? "/",
  markdown: {
    config(md) {
      geoTracePlugin(md, {
        srcRoot: resolve(import.meta.dirname, "../public"),
        geoConfig: defineGeoConfig({
          // OpenFreeMap: Liberty light style, Dark dark style (no API key)
          provider: Provider.OpenFreeMap.value,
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
