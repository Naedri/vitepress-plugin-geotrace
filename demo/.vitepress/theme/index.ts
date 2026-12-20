import DefaultTheme from "vitepress/theme";
import { GeoTrace } from "../../../src/components";

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("GeoTrace", GeoTrace);
  },
};
