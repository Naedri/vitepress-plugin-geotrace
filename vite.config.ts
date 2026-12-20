import { resolve } from "node:path";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

export default defineConfig({
  plugins: [vue(), dts({ tsconfigPath: "./tsconfig.json", include: ["src"] })],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  build: {
    lib: {
      entry: {
        index: resolve(import.meta.dirname, "src/index.ts"),
        client: resolve(import.meta.dirname, "src/components/GeoTrace.vue"),
        markdown: resolve(import.meta.dirname, "src/markdown/index.ts"),
        config: resolve(import.meta.dirname, "src/config/index.ts"),
      },
      formats: ["es"],
      cssFileName: "style",
    },
    rollupOptions: {
      external: [
        "vue",
        "maplibre-gl",
        "markdown-it",
        "@tmcw/togeojson",
        "@xmldom/xmldom",
        /^node:/,
      ],
    },
  },
});
