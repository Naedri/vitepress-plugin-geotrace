import { describe, expect, it } from "vitest";
import { Attribution, Provider } from "../../src/config/provider";
import { providers } from "../../src/config/providers";

describe("Provider metadata", () => {
  it("has unique config values", () => {
    const values = Object.values(Provider).map((p) => p.value);
    expect(new Set(values).size).toBe(values.length);
  });

  it("has a documentation URL for every provider", () => {
    for (const provider of Object.values(Provider)) {
      expect(provider.documentation).toMatch(/^https:\/\//);
    }
  });

  it("exposes exactly one strategy per provider in the registry", () => {
    const entries = Object.values(Provider);
    expect(Object.keys(providers)).toHaveLength(entries.length);
    for (const provider of entries) {
      expect(providers[provider.value]).toBeTypeOf("function");
    }
  });
});

describe("Attribution", () => {
  it("matches the credits required by each provider's official documentation", () => {
    expect(Attribution).toEqual({
      [Provider.Osm.value]: {
        light: "© OpenStreetMap contributors",
        dark: "© OpenStreetMap contributors, © CARTO",
      },
      [Provider.OsmTinted.value]: {
        light: "© OpenStreetMap contributors",
        dark: "© OpenStreetMap contributors",
      },
      [Provider.Carto.value]: {
        light: "© OpenStreetMap contributors, © CARTO",
        dark: "© OpenStreetMap contributors, © CARTO",
      },
      [Provider.Esri.value]: {
        light: "Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS User Community",
        dark: "Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS User Community",
      },
      [Provider.OpenFreeMap.value]: {
        light: "OpenFreeMap © OpenMapTiles Data from OpenStreetMap",
        dark: "OpenFreeMap © OpenMapTiles Data from OpenStreetMap",
      },
      [Provider.MapTiler.value]: {
        light: "© MapTiler © OpenStreetMap contributors",
        dark: "© MapTiler © OpenStreetMap contributors",
      },
    });
  });
});
