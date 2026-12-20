// Provider metadata and credits. Const object + type alias (TS enums cannot
// carry metadata); values match the `provider` config strings.

export const Provider = {
  Osm: {
    value: "osm",
    // Dark tiles are CARTO Dark Matter (see Provider.Carto).
    documentation: "https://operations.osmfoundation.org/policies/tiles/",
  },
  OsmTinted: {
    value: "osm-tinted",
    documentation: "https://operations.osmfoundation.org/policies/tiles/",
  },
  Carto: {
    value: "carto",
    documentation: "https://carto.com/basemaps/",
  },
  Esri: {
    value: "esri",
    documentation: "https://developers.arcgis.com/documentation/esri-and-data-attribution/",
  },
  OpenFreeMap: {
    value: "openfreemap",
    documentation: "https://openfreemap.org/",
  },
  MapTiler: {
    value: "maptiler",
    documentation: "https://www.maptiler.com/copyright/",
  },
} as const;

export type Provider = (typeof Provider)[keyof typeof Provider]["value"];

export interface Attribution {
  light: string;
  dark: string;
}

// Required credits per provider and theme (see Provider.*.documentation).
export const Attribution: Record<Provider, Attribution> = {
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
};
