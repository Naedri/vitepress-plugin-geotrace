import { describe, expect, it } from "vitest";
import { assertValidTraceStyle, resolveTraceStyle } from "../../src/config/traceStyle";

describe("resolveTraceStyle", () => {
  it("returns the built-in defaults for an empty style", () => {
    const light = resolveTraceStyle(undefined, false);
    const dark = resolveTraceStyle(undefined, true);
    expect(light.lineColor).toBe("#ff6600");
    expect(light.lineWeight).toBe(3);
    expect(light.fillOpacity).toBe(0.15);
    expect(dark.lineColor).toBe("#ff8a3d");
    expect(dark.lineWeight).toBe(2.5);
    expect(dark.fillOpacity).toBe(0.25);
  });

  it("derives fillColor from lineColor when not set", () => {
    const style = resolveTraceStyle({ lineColor: "#00ff00" }, false);
    expect(style.fillColor).toBe("#00ff00");
  });

  it("applies theme overrides over the flat values", () => {
    const style = resolveTraceStyle({ lineColor: "#ff0000", dark: { lineColor: "#0000ff" } }, true);
    expect(style.lineColor).toBe("#0000ff");
  });

  it("keeps an explicit fillColor even when the line color changes", () => {
    const style = resolveTraceStyle({ lineColor: "#ff0000", fillColor: "#00ff00" }, false);
    expect(style.fillColor).toBe("#00ff00");
  });

  it("defaults poiStrokeColor to white in both themes and honors overrides", () => {
    expect(resolveTraceStyle(undefined, false).poiStrokeColor).toBe("#ffffff");
    expect(resolveTraceStyle(undefined, true).poiStrokeColor).toBe("#ffffff");
    expect(resolveTraceStyle({ poiStrokeColor: "#000000" }, true).poiStrokeColor).toBe("#000000");
    expect(
      resolveTraceStyle({ poiStrokeColor: "#111111", dark: { poiStrokeColor: "#222222" } }, true)
        .poiStrokeColor,
    ).toBe("#222222");
  });
});

describe("assertValidTraceStyle", () => {
  it("accepts hex colors and positive weights", () => {
    expect(() => assertValidTraceStyle({ lineColor: "#abc", lineWeight: 2 }, "test")).not.toThrow();
  });

  it("rejects a bad color with the property name", () => {
    expect(() => assertValidTraceStyle({ light: { fillColor: "red" } }, "block")).toThrow(
      /light\.fillColor "red"/,
    );
  });

  it("rejects a non-positive weight", () => {
    expect(() => assertValidTraceStyle({ dark: { lineWeight: 0 } }, "global")).toThrow(
      /dark\.lineWeight/,
    );
  });

  it("rejects a bad poiStrokeColor with the property name", () => {
    expect(() => assertValidTraceStyle({ poiStrokeColor: "red" }, "block")).toThrow(
      /poiStrokeColor "red"/,
    );
  });
});
