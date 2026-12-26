import DefaultTheme from "vitepress/theme";
import type { Theme } from "vitepress";
import { GeoTrace } from "../../../src/components";

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("GeoTrace", GeoTrace);
  },
} satisfies Theme;
