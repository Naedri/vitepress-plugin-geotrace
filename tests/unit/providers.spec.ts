import { describe, expect, it, vi } from "vitest";
import type { StyleSpecification } from "maplibre-gl";
import { defineGeoConfig } from "../../src/config/defineGeoConfig";
import { Attribution, Provider } from "../../src/config/provider";
import { providers, type MapStyle } from "../../src/config/providers";

describe("defineGeoConfig", () => {
  it("resolves the API key from the environment", () => {
    process.env.TEST_GEO_KEY = "abc123";
    expect(defineGeoConfig({ provider: "maptiler", apiKeyEnv: "TEST_GEO_KEY" }).apiKey).toBe(
      "abc123",
    );
    delete process.env.TEST_GEO_KEY;
  });

  it("warns when the env var is missing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    defineGeoConfig({ apiKeyEnv: "TEST_GEO_MISSING" });
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/not set/));
    warn.mockRestore();
  });

  it("passes through a keyless config", () => {
    expect(defineGeoConfig({}).apiKey).toBeUndefined();
  });
});

function rasterSource(style: MapStyle): { tiles: string[]; attribution: string } {
  expect(typeof style).not.toBe("string");
  return Object.values((style as StyleSpecification).sources)[0] as {
    tiles: string[];
    attribution: string;
  };
}

describe("providers", () => {
  it("osm works without an API key", () => {
    const style = providers[Provider.Osm.value]();
    expect(style.light).toHaveProperty("sources");
    expect(style.dark).toHaveProperty("sources");
  });

  it("maptiler templates the API key into tile URLs", () => {
    const style = providers[Provider.MapTiler.value]("secret");
    expect(rasterSource(style.light).tiles[0]).toContain("key=secret");
    expect(rasterSource(style.light).attribution).toContain("OpenStreetMap");
  });

  it("has a valid style for every provider and theme", () => {
    for (const make of Object.values(providers)) {
      const s = make("k");
      for (const style of [s.light, s.dark]) {
        if (typeof style === "string") {
          expect(style).toMatch(/^https:\/\//);
        } else {
          expect(style.version).toBe(8);
        }
      }
    }
  });

  it.each([
    Provider.Osm.value,
    Provider.OsmTinted.value,
    Provider.Carto.value,
    Provider.Esri.value,
    Provider.MapTiler.value,
  ])("providers[%s] applies Attribution credits to both themes", (name) => {
    const style = providers[name]();
    expect(rasterSource(style.light).attribution).toBe(Attribution[name].light);
    expect(rasterSource(style.dark).attribution).toBe(Attribution[name].dark);
  });

  it("serves the documented light tiles for every provider", () => {
    expect(rasterSource(providers[Provider.Osm.value]().light).tiles[0]).toBe(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    );
    expect(rasterSource(providers[Provider.OsmTinted.value]().light).tiles[0]).toBe(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    );
    expect(rasterSource(providers[Provider.Carto.value]().light).tiles[0]).toContain("light_all");
    expect(rasterSource(providers[Provider.Esri.value]().light).tiles[0]).toContain(
      "World_Light_Gray_Base",
    );
    expect(rasterSource(providers[Provider.MapTiler.value]("k").light).tiles[0]).toContain(
      "maps/streets",
    );
    expect(providers[Provider.OpenFreeMap.value]().light).toBe(
      "https://tiles.openfreemap.org/styles/liberty",
    );
  });

  it("carto serves Positron and Dark Matter without an API key", () => {
    const style = providers[Provider.Carto.value]();
    expect(rasterSource(style.light).tiles[0]).toContain("light_all");
    expect(rasterSource(style.dark).tiles[0]).toContain("dark_all");
  });

  it("esri serves the Canvas gray basemaps without an API key", () => {
    const style = providers[Provider.Esri.value]();
    expect(rasterSource(style.light).tiles[0]).toContain("World_Light_Gray_Base");
    expect(rasterSource(style.dark).tiles[0]).toContain("World_Dark_Gray_Base");
  });

  it("openfreemap returns the Liberty and Dark style URLs", () => {
    const style = providers[Provider.OpenFreeMap.value]();
    expect(style.light).toBe("https://tiles.openfreemap.org/styles/liberty");
    expect(style.dark).toBe("https://tiles.openfreemap.org/styles/dark");
  });

  it("osm-tinted darkens the raster layer via paint properties", () => {
    const style = providers[Provider.OsmTinted.value]();
    expect(rasterSource(style.dark).tiles[0]).toContain("tile.openstreetmap.org");
    const layer = (style.dark as StyleSpecification).layers[0];
    expect(layer.type).toBe("raster");
    if (layer.type !== "raster") return;
    expect(layer.paint?.["raster-brightness-max"]).toBeLessThan(1);
  });
});
