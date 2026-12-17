import { resolve } from "node:path";
import type MarkdownIt from "markdown-it";
import type StateBlock from "markdown-it/lib/rules_block/state_block.mjs";
import { convertKml } from "../build/convertKml";
import type { GeoConfig } from "../config/defineGeoConfig";
import { assertValidTraceStyle, type TraceStyle } from "../config/traceStyle";

export interface GeoTracePluginOptions {
  // Root directory used to resolve local `src` paths
  srcRoot: string;
  // Global config from defineGeoConfig (provider, apiKey)
  geoConfig?: GeoConfig & { apiKey?: string };
}

// Parse `key: value` lines, stripping surrounding quotes
function parseProps(lines: string[]): Record<string, string> {
  const props: Record<string, string> = {};
  for (const line of lines) {
    const match = line.match(/^(\w+):\s*(.+)$/);
    if (match) {
      props[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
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
    if (!props.src) {
      throw new Error(":::geo block requires a `src` property");
    }
    if (/^https?:\/\/.+\.(kml|gpx)($|\?)/.test(props.src)) {
      throw new Error(
        "Remote KML/GPX files are not supported; use a local file or a remote .geojson",
      );
    }

    // Per-block style overrides, merged over the global traceStyle
    const blockStyle: TraceStyle = {};
    if (props.color) blockStyle.lineColor = props.color;
    if (props.lineColor) blockStyle.lineColor = props.lineColor;
    if (props.lineWeight) blockStyle.lineWeight = Number(props.lineWeight);
    if (props.fillColor) blockStyle.fillColor = props.fillColor;
    if (props.fillOpacity) blockStyle.fillOpacity = Number(props.fillOpacity);
    assertValidTraceStyle(blockStyle, `:::geo block "${props.src}"`);

    const style: TraceStyle = { ...(options.geoConfig?.traceStyle ?? {}), ...blockStyle };
    // A flat per-block value wins over the global per-theme values for the same property
    for (const theme of ["light", "dark"] as const) {
      for (const key of Object.keys(blockStyle) as Array<keyof TraceStyle>) {
        if (key !== "light" && key !== "dark") delete style[theme]?.[key];
      }
    }

    // Remote srcs are fetched client-side by the component (GeoJSON only)
    const attrs = [
      props.src.startsWith("http")
        ? ""
        : `data="${encodeURIComponent(JSON.stringify(convertKml(resolve(options.srcRoot, props.src.replace(/^\//, "")))))}"`,
      `source-file="${props.src}"`,
      props.color || props.lineColor ? `color="${props.lineColor ?? props.color}"` : "",
      `style-json="${encodeURIComponent(JSON.stringify(style))}"`,
      options.geoConfig?.provider ? `provider="${options.geoConfig.provider}"` : "",
      options.geoConfig?.apiKey ? `api-key="${options.geoConfig.apiKey}"` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const token = state.push("html_block", "", 0);
    token.content = `<GeoTrace ${attrs} />\n`;
    state.line = endLine + 1;
    return true;
  });
}
