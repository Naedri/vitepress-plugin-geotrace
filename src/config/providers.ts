import type { StyleSpecification } from "maplibre-gl";

// A provider builds the two MapLibre styles (light / dark); apiKey is optional
export type TileProvider = (apiKey?: string) => {
  light: StyleSpecification;
  dark: StyleSpecification;
};

function raster(tiles: string[], attribution: string): StyleSpecification {
  const id = attribution.slice(0, 10).replace(/\W/g, "").toLowerCase();
  return {
    version: 8,
    sources: { [id]: { type: "raster", tiles, attribution } },
    layers: [{ id, type: "raster", source: id }],
  };
}

export const providers: Record<string, TileProvider> = {
  // Keyless presets (v1 default)
  osm: () => ({
    light: raster(
      ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      "© OpenStreetMap contributors",
    ),
    dark: raster(
      ["https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"],
      "© OpenStreetMap contributors, © CARTO",
    ),
  }),
  // API-key provider example: pass key via defineGeoConfig({ apiKeyEnv: 'MAPTILER_KEY' })
  maptiler: (apiKey) => ({
    light: raster(
      [`https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=${apiKey ?? ""}`],
      "© MapTiler",
    ),
    dark: raster(
      [`https://api.maptiler.com/maps/dark/{z}/{x}/{y}.png?key=${apiKey ?? ""}`],
      "© MapTiler",
    ),
  }),
};
