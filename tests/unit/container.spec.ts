import { join } from "node:path";
import MarkdownIt from "markdown-it";
import { describe, expect, it, vi } from "vitest";
import { geoTracePlugin } from "@/markdown";

const md = () => {
  const instance = new MarkdownIt();
  geoTracePlugin(instance, { srcRoot: join(__dirname, "../fixtures") });
  return instance;
};

describe("geoTracePlugin", () => {
  it("renders a GeoTrace component with src and lineColor", () => {
    const html = md().render(':::geo\nsrc: trace.kml\nlineColor: "#ff6600"\n:::\n');
    expect(html).toContain("<GeoTrace");
    expect(html).toContain('line-color="#ff6600"');
    expect(html).toContain('source-file="trace.kml"');
    expect(decodeURIComponent(html.match(/data="([^"]+)"/)![1])).toContain("LineString");
  });

  it("throws when src is missing", () => {
    expect(() => md().render(':::geo\nlineColor: "#ff6600"\n:::\n')).toThrow(/requires a `src`/);
  });

  it("passes a remote GeoJSON src to the component without data", () => {
    const html = md().render(":::geo\nsrc: https://example.com/trace.geojson\n:::\n");
    expect(html).toContain('source-file="https://example.com/trace.geojson"');
    expect(html).not.toContain("data=");
  });

  it("encodes global and per-block style overrides into style-json", () => {
    const instance = new MarkdownIt();
    geoTracePlugin(instance, {
      srcRoot: join(__dirname, "../fixtures"),
      geoConfig: {
        traceStyle: { lineColor: "#111111", lineWeight: 4, dark: { lineColor: "#222222" } },
      },
    });
    const html = instance.render(":::geo\nsrc: trace.kml\nlineWeight: 2\n:::\n");
    const style = JSON.parse(decodeURIComponent(html.match(/style-json="([^"]+)"/)![1])) as Record<
      string,
      unknown
    > & { dark?: Record<string, unknown> };
    expect(style.lineColor).toBe("#111111"); // global default kept
    expect(style.lineWeight).toBe(2); // per-block override wins
    expect(style.dark).toEqual({ lineColor: "#222222" }); // unrelated theme value kept
  });

  it("throws on an invalid per-block color", () => {
    expect(() => md().render(':::geo\nsrc: trace.kml\nlineColor: "red"\n:::\n')).toThrow(
      /invalid lineColor/,
    );
  });

  it("encodes a per-block poiStrokeColor into style-json", () => {
    const html = md().render(':::geo\nsrc: trace.kml\npoiStrokeColor: "#123456"\n:::\n');
    const style = JSON.parse(decodeURIComponent(html.match(/style-json="([^"]+)"/)![1])) as Record<
      string,
      unknown
    >;
    expect(style.poiStrokeColor).toBe("#123456");
  });

  it("throws on an invalid per-block poiStrokeColor", () => {
    expect(() => md().render(':::geo\nsrc: trace.kml\npoiStrokeColor: "red"\n:::\n')).toThrow(
      /invalid poiStrokeColor/,
    );
  });

  it("parses per-theme sub-blocks inside a :::geo block", () => {
    const html = md().render(
      ':::geo\nsrc: trace.kml\nlight:\n  lineColor: "#1565c0"\ndark:\n  lineColor: "#4fc3f7"\n  lineWeight: 4\n:::\n',
    );
    const style = JSON.parse(decodeURIComponent(html.match(/style-json="([^"]+)"/)![1])) as {
      light?: { lineColor?: string };
      dark?: { lineColor?: string; lineWeight?: number };
    };
    expect(style.light).toEqual({ lineColor: "#1565c0" });
    expect(style.dark).toEqual({ lineColor: "#4fc3f7", lineWeight: 4 });
  });

  it("throws on a remote KML src", () => {
    expect(() => md().render(":::geo\nsrc: https://example.com/trace.kml\n:::\n")).toThrow(
      /Remote KML/,
    );
  });

  it("calls convertKml for a .kml source", async () => {
    vi.doMock("@/build", () => ({
      convertKml: vi.fn(() => ({ type: "FeatureCollection", features: [] })),
    }));
    vi.resetModules();
    const { geoTracePlugin: plugin } = await import("@/markdown");
    const { convertKml } = await import("@/build");
    const instance = new MarkdownIt();
    plugin(instance, { srcRoot: join(__dirname, "../fixtures") });
    instance.render(":::geo\nsrc: trace.kml\n:::\n");
    expect(convertKml).toHaveBeenCalledOnce();
    vi.doUnmock("@/build");
  });
});

describe("downloadLabel", () => {
  it("emits no download-label attribute when unset (component default applies)", () => {
    const html = md().render(":::geo\nsrc: trace.kml\n:::\n");
    expect(html).not.toContain("download-label=");
  });

  it("passes the global downloadLabel from geoConfig", () => {
    const instance = new MarkdownIt();
    geoTracePlugin(instance, {
      srcRoot: join(__dirname, "../fixtures"),
      geoConfig: { downloadLabel: "Télécharger" },
    });
    const html = instance.render(":::geo\nsrc: trace.kml\n:::\n");
    expect(html).toContain(`download-label="${encodeURIComponent("Télécharger")}"`);
  });

  it("lets a per-block downloadLabel override the global one", () => {
    const instance = new MarkdownIt();
    geoTracePlugin(instance, {
      srcRoot: join(__dirname, "../fixtures"),
      geoConfig: { downloadLabel: "Global" },
    });
    const html = instance.render(':::geo\nsrc: trace.kml\ndownloadLabel: "<svg />"\n:::\n');
    expect(html).toContain(`download-label="${encodeURIComponent("<svg />")}"`);
    expect(html).not.toContain("Global");
  });

  it("encodes an empty per-block downloadLabel so the component hides the button", () => {
    const html = md().render(':::geo\nsrc: trace.kml\ndownloadLabel: ""\n:::\n');
    expect(html).toContain('download-label=""');
  });
});

describe("fullscreenLabel", () => {
  it("emits no fullscreen-label attribute when unset (component default applies)", () => {
    const html = md().render(":::geo\nsrc: trace.kml\n:::\n");
    expect(html).not.toContain("fullscreen-label=");
  });

  it("passes the global fullscreenLabel from geoConfig", () => {
    const instance = new MarkdownIt();
    geoTracePlugin(instance, {
      srcRoot: join(__dirname, "../fixtures"),
      geoConfig: { fullscreenLabel: "Plein écran" },
    });
    const html = instance.render(":::geo\nsrc: trace.kml\n:::\n");
    expect(html).toContain(`fullscreen-label="${encodeURIComponent("Plein écran")}"`);
  });

  it("lets a per-block fullscreenLabel override the global one", () => {
    const instance = new MarkdownIt();
    geoTracePlugin(instance, {
      srcRoot: join(__dirname, "../fixtures"),
      geoConfig: { fullscreenLabel: "Global" },
    });
    const html = instance.render(':::geo\nsrc: trace.kml\nfullscreenLabel: "<svg />"\n:::\n');
    expect(html).toContain(`fullscreen-label="${encodeURIComponent("<svg />")}"`);
    expect(html).not.toContain("Global");
  });

  it("encodes an empty per-block fullscreenLabel so the component hides the button", () => {
    const html = md().render(':::geo\nsrc: trace.kml\nfullscreenLabel: ""\n:::\n');
    expect(html).toContain('fullscreen-label=""');
  });
});

describe("geoTracePlugin (gpx)", () => {
  it("renders a GeoTrace component with a local gpx src", () => {
    const instance = new MarkdownIt();
    geoTracePlugin(instance, { srcRoot: join(__dirname, "../fixtures") });
    const html = instance.render(":::geo\nsrc: trace.gpx\n:::\n");
    expect(html).toContain('source-file="trace.gpx"');
    expect(decodeURIComponent(html.match(/data="([^"]+)"/)![1])).toContain("LineString");
  });

  it("throws on a remote GPX src", () => {
    expect(() => md().render(":::geo\nsrc: https://example.com/trace.gpx\n:::\n")).toThrow(
      /Remote KML\/GPX/,
    );
  });
});
