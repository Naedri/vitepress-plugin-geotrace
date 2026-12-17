import DefaultTheme from "vitepress/theme";
import GeoTrace from "../../../src/client/GeoTrace.vue";

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("GeoTrace", GeoTrace);
  },
};
