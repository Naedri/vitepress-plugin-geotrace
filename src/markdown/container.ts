import { resolve } from "node:path";
import type MarkdownIt from "markdown-it";
import type StateBlock from "markdown-it/lib/rules_block/state_block.mjs";
import { convertKml } from "../build/convertKml";

export interface GeoTracePluginOptions {
  // Root directory used to resolve local `src` paths
  srcRoot: string;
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

    const filePath = resolve(options.srcRoot, props.src.replace(/^\//, ""));
    const data = convertKml(filePath);

    const token = state.push("html_block", "", 0);
    const attrs = [
      `data="${encodeURIComponent(JSON.stringify(data))}"`,
      `source-file="${props.src}"`,
      props.color ? `color="${props.color}"` : "",
    ]
      .filter(Boolean)
      .join(" ");
    token.content = `<GeoTrace ${attrs} />\n`;
    state.line = endLine + 1;
    return true;
  });
}
