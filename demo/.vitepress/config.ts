import { resolve } from "node:path";
import { defineConfig } from "vitepress";
import { loadEnv } from "vite";
import { geoTracePlugin } from "../../src/markdown";
import { defineGeoConfig, Provider } from "../../src/config";

// Load .env files into process.env (environment variables take precedence).
Object.assign(process.env, loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), ""));

export default defineConfig({
  // GitHub Pages serves project sites from /<repo>/
  base: process.env.BASE_PATH ?? "/",
  vite: {
    resolve: {
      alias: {
        "@": resolve(import.meta.dirname, "../../src"),
      },
    },
  },
  themeConfig: {
    socialLinks: [
      {
        icon: "github",
        link: "https://github.com/Naedri/vitepress-plugin-geotrace",
      },
    ],
    footer: {
      copyright: "License MIT",
    },
  },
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
