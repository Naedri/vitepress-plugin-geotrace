// Trace appearance: global defaults from defineGeoConfig, overridable per :::geo block,
// and per-theme via the `light` / `dark` sub-objects.
export interface TraceStyle {
  // Line color; `color:` in a :::geo block is an alias for this
  lineColor?: string;
  // Line thickness in pixels
  lineWeight?: number;
  // Polygon fill color; defaults to the line color
  fillColor?: string;
  // Polygon fill opacity
  fillOpacity?: number;
  // Point-of-interest marker stroke color; white in both themes by default
  poiStrokeColor?: string;
  // Theme-specific overrides, merged over the top-level values
  light?: Omit<TraceStyle, "light" | "dark">;
  dark?: Omit<TraceStyle, "light" | "dark">;
}

export type ResolvedTraceStyle = Required<Omit<TraceStyle, "light" | "dark">>;

export const DEFAULT_TRACE_STYLE: ResolvedTraceStyle = {
  // Slightly different defaults so light and dark themes both read well
  lineColor: "#ff6600",
  lineWeight: 3,
  fillColor: "#ff6600",
  fillOpacity: 0.15,
  poiStrokeColor: "#ffffff",
};

export const DARK_TRACE_STYLE: Partial<ResolvedTraceStyle> = {
  lineColor: "#ff8a3d",
  lineWeight: 2.5,
  fillOpacity: 0.25,
};

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function pick(style: TraceStyle, dark: boolean): ResolvedTraceStyle {
  // Built-in defaults differ slightly per theme so traces read well on both
  const base: ResolvedTraceStyle = { ...DEFAULT_TRACE_STYLE, ...(dark ? DARK_TRACE_STYLE : {}) };
  const theme = dark ? style.dark : style.light;
  const flat = { ...style, ...theme };
  if (flat.lineColor) base.lineColor = flat.lineColor;
  if (flat.lineWeight !== undefined) base.lineWeight = flat.lineWeight;
  if (flat.fillColor) base.fillColor = flat.fillColor;
  if (flat.fillOpacity !== undefined) base.fillOpacity = flat.fillOpacity;
  if (flat.poiStrokeColor) base.poiStrokeColor = flat.poiStrokeColor;
  return base;
}

// Resolves a style for one theme, filling unspecified values from defaults
// and deriving fillColor from lineColor when only the line color was set.
export function resolveTraceStyle(
  style: TraceStyle | undefined,
  dark: boolean,
): ResolvedTraceStyle {
  const resolved = pick(style ?? {}, dark);
  if (!style?.fillColor && !style?.light?.fillColor && !style?.dark?.fillColor) {
    resolved.fillColor = resolved.lineColor;
  }
  return resolved;
}

// Validates user-supplied colors (build time); throws with a readable message
export function assertValidTraceStyle(style: TraceStyle, where: string): void {
  const colors: Array<[string, string | undefined]> = [
    ["lineColor", style.lineColor],
    ["fillColor", style.fillColor],
    ["poiStrokeColor", style.poiStrokeColor],
    ["light.lineColor", style.light?.lineColor],
    ["light.fillColor", style.light?.fillColor],
    ["light.poiStrokeColor", style.light?.poiStrokeColor],
    ["dark.lineColor", style.dark?.lineColor],
    ["dark.fillColor", style.dark?.fillColor],
    ["dark.poiStrokeColor", style.dark?.poiStrokeColor],
  ];
  for (const [name, value] of colors) {
    if (value !== undefined && !HEX.test(value)) {
      throw new Error(`${where}: invalid ${name} "${value}" (expected a hex color like "#ff6600")`);
    }
  }
  const weights: Array<[string, number | undefined]> = [
    ["lineWeight", style.lineWeight],
    ["light.lineWeight", style.light?.lineWeight],
    ["dark.lineWeight", style.dark?.lineWeight],
  ];
  for (const [name, value] of weights) {
    if (value !== undefined && !(value > 0)) {
      throw new Error(`${where}: invalid ${name} "${value}" (expected a positive number)`);
    }
  }
}
