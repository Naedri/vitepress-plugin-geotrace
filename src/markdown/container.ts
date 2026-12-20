import { resolve } from "node:path";
import type MarkdownIt from "markdown-it";
import type StateBlock from "markdown-it/lib/rules_block/state_block.mjs";
import { convertKml } from "../build";
import type { GeoConfig } from "../config";
import { assertValidTraceStyle, type TraceStyle } from "../config";

export interface GeoTracePluginOptions {
  // Root directory used to resolve local `src` paths
  srcRoot: string;
  // Global config from defineGeoConfig (provider, apiKey)
  geoConfig?: GeoConfig & { apiKey?: string };
}

// Parse `key: value` lines, stripping surrounding quotes.
// Supports per-theme sub-blocks: a `light:` or `dark:` line followed by
// indented `key: value` lines is nested into a theme object.
function clean(raw: string): string {
  return raw.trim().replace(/^["']|["']$/g, "");
}

function parseProps(lines: string[]): Record<string, string | Record<string, string>> {
  const props: Record<string, string | Record<string, string>> = {};
  let theme: "light" | "dark" | undefined;
  for (const line of lines) {
    const themeMatch = line.match(/^(light|dark):\s*$/);
    if (themeMatch) {
      theme = themeMatch[1] as "light" | "dark";
      props[theme] ??= {};
      continue;
    }
    const match = line.match(/^(\s*)(\w+):\s*(.+)$/);
    if (!match) continue;
    const [, ws, key, raw] = match;
    if (theme && ws.length > 0) {
      (props[theme] as Record<string, string>)[key] = clean(raw);
    } else {
      theme = undefined;
      props[key] = clean(raw);
    }
  }
  return props;
}

// markdown-it plugin: :::geo ... ::: block -> <GeoTrace :data :color>
export function geoTracePlugin(md: MarkdownIt, options: GeoTracePluginOptions): void {
  md.block.ruler.before("fence", "geo_container", (state: StateBlock, startLine: number) => {
    const start = state.bMarks[startLine] + state.tShift[startLine];
    if (!state.src.slice(start).startsWith(":::geo")) return false;

    let endLine = startLine + 1;
    while (endLine < state.lineMax && !state.src.slice(state.bMarks[endLine]).startsWith(":::")) {
      endLine++;
    }
    if (endLine >= state.lineMax) {
      throw new Error(":::geo block not closed (missing closing :::)");
    }

    const content = state
      .getLines(startLine + 1, endLine, state.blkIndent, true)
      .split("\n")
      .filter(Boolean);
    const props = parseProps(content);
    const prop = (key: string): string | undefined => {
      const value = props[key];
      return typeof value === "string" ? value : undefined;
    };
    const src = prop("src");
    if (!src) {
      throw new Error(":::geo block requires a `src` property");
    }
    if (/^https?:\/\/.+\.(kml|gpx)($|\?)/.test(src)) {
      throw new Error(
        "Remote KML/GPX files are not supported; use a local file or a remote .geojson",
      );
    }

    // Per-block style overrides, merged over the global traceStyle
    const blockStyle: TraceStyle = {};
    if (prop("lineColor")) blockStyle.lineColor = prop("lineColor");
    if (prop("lineWeight")) blockStyle.lineWeight = Number(prop("lineWeight"));
    if (prop("fillColor")) blockStyle.fillColor = prop("fillColor");
    if (prop("fillOpacity")) blockStyle.fillOpacity = Number(prop("fillOpacity"));
    if (prop("poiStrokeColor")) blockStyle.poiStrokeColor = prop("poiStrokeColor");
    for (const theme of ["light", "dark"] as const) {
      const nested = props[theme];
      if (typeof nested !== "object") continue;
      const themeStyle: TraceStyle = { ...blockStyle[theme], ...nested };
      if (themeStyle.lineWeight !== undefined)
        themeStyle.lineWeight = Number(themeStyle.lineWeight);
      if (themeStyle.fillOpacity !== undefined)
        themeStyle.fillOpacity = Number(themeStyle.fillOpacity);
      blockStyle[theme] = themeStyle;
    }
    assertValidTraceStyle(blockStyle, `:::geo block "${src}"`);

    const style: TraceStyle = { ...(options.geoConfig?.traceStyle ?? {}), ...blockStyle };
    for (const theme of ["light", "dark"] as const) {
      if (blockStyle[theme]) {
        style[theme] = { ...options.geoConfig?.traceStyle?.[theme], ...blockStyle[theme] };
      }
    }
    // A flat per-block value wins over the global per-theme values for the same property
    for (const theme of ["light", "dark"] as const) {
      for (const key of Object.keys(blockStyle) as Array<keyof TraceStyle>) {
        if (key !== "light" && key !== "dark") delete style[theme]?.[key];
      }
    }

    // Per-block label overrides the global one; "" hides the button
    const blockLabel = prop("downloadLabel");
    const downloadLabel = blockLabel !== undefined ? blockLabel : options.geoConfig?.downloadLabel;
    const labelAttr =
      downloadLabel !== undefined ? ` download-label="${encodeURIComponent(downloadLabel)}"` : "";

    // Per-block fullscreen label overrides the global one; "" hides the button
    const blockFullscreenLabel = prop("fullscreenLabel");
    const fullscreenLabel =
      blockFullscreenLabel !== undefined
        ? blockFullscreenLabel
        : options.geoConfig?.fullscreenLabel;
    const fullscreenLabelAttr =
      fullscreenLabel !== undefined
        ? ` fullscreen-label="${encodeURIComponent(fullscreenLabel)}"`
        : "";

    // Remote srcs are fetched client-side by the component (GeoJSON only)
    const attrs = [
      src.startsWith("http")
        ? ""
        : `data="${encodeURIComponent(JSON.stringify(convertKml(resolve(options.srcRoot, src.replace(/^\//, "")))))}"`,
      `source-file="${src}"`,
      prop("lineColor") ? `line-color="${prop("lineColor")}"` : "",
      `style-json="${encodeURIComponent(JSON.stringify(style))}"`,
      options.geoConfig?.provider ? `provider="${options.geoConfig.provider}"` : "",
      options.geoConfig?.apiKey ? `api-key="${options.geoConfig.apiKey}"` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const token = state.push("html_block", "", 0);
    token.content = `<GeoTrace ${attrs}${labelAttr}${fullscreenLabelAttr} />\n`;
    state.line = endLine + 1;
    return true;
  });
}
