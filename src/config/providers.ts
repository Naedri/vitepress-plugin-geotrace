import type { StyleSpecification } from "maplibre-gl";
import { Attribution, Provider } from "./provider";

export { Attribution, Provider };

// A style is an inline StyleSpecification or a style JSON URL (both accepted by MapLibre).
export type MapStyle = StyleSpecification | string;

// A provider builds the two MapLibre styles (light / dark); apiKey is optional
export type TileProvider = (apiKey?: string) => {
  light: MapStyle;
  dark: MapStyle;
};

// Raster paint properties, used to tint standard OSM tiles for dark mode
interface RasterPaint {
  "raster-hue-rotate"?: number;
  "raster-brightness-min"?: number;
  "raster-brightness-max"?: number;
  "raster-contrast"?: number;
  "raster-saturation"?: number;
  "raster-opacity"?: number;
}

function raster(tiles: string[], attribution: string, paint?: RasterPaint): StyleSpecification {
  const id = attribution.slice(0, 10).replace(/\W/g, "").toLowerCase();
  return {
    version: 8,
    sources: { [id]: { type: "raster", tiles, attribution } },
    layers: [{ id, type: "raster", source: id, ...(paint ? { paint } : {}) }],
  };
}

const OSM_TILES = ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"];

export const providers: Record<Provider, TileProvider> = {
  // Keyless (v1 default); dark tiles are CARTO Dark Matter.
  [Provider.Osm.value]: () => {
    const credit = Attribution[Provider.Osm.value];
    return {
      light: raster(OSM_TILES, credit.light),
      dark: raster(["https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"], credit.dark),
    };
  },
  // OSM tiles dimmed for dark mode (a tint, not a true dark style: no raster invert).
  [Provider.OsmTinted.value]: () => {
    const credit = Attribution[Provider.OsmTinted.value];
    return {
      light: raster(OSM_TILES, credit.light),
      dark: raster(OSM_TILES, credit.dark, {
        "raster-brightness-max": 0.65,
        "raster-contrast": 0.9,
        "raster-saturation": 0.4,
      }),
    };
  },
  // Keyless CARTO basemaps (Positron / Dark Matter), rate-limited.
  [Provider.Carto.value]: () => {
    const credit = Attribution[Provider.Carto.value];
    return {
      light: raster(["https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"], credit.light),
      dark: raster(["https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"], credit.dark),
    };
  },
  // Keyless Esri Canvas basemaps (note the {z}/{y}/{x} tile order).
  [Provider.Esri.value]: () => {
    const credit = Attribution[Provider.Esri.value];
    return {
      light: raster(
        [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        ],
        credit.light,
      ),
      dark: raster(
        [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        ],
        credit.dark,
      ),
    };
  },
  // Keyless OpenFreeMap vector styles; credits travel in the style JSON.
  [Provider.OpenFreeMap.value]: () => ({
    light: "https://tiles.openfreemap.org/styles/liberty",
    dark: "https://tiles.openfreemap.org/styles/dark",
  }),
  // API-key provider (key via defineGeoConfig's apiKeyEnv).
  [Provider.MapTiler.value]: (apiKey) => {
    const credit = Attribution[Provider.MapTiler.value];
    return {
      light: raster(
        [`https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=${apiKey ?? ""}`],
        credit.light,
      ),
      dark: raster(
        [`https://api.maptiler.com/maps/dark/{z}/{x}/{y}.png?key=${apiKey ?? ""}`],
        credit.dark,
      ),
    };
  },
};
