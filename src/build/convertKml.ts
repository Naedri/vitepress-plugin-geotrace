import { readFileSync } from "node:fs";
import type { FeatureCollection } from "geojson";
import { DOMParser } from "@xmldom/xmldom";
import { kml } from "@tmcw/togeojson";

// Convert a local KML file to GeoJSON; passthrough if already GeoJSON
export function convertKml(filePath: string): FeatureCollection {
  if (filePath.endsWith(".geojson")) {
    const data: unknown = JSON.parse(readFileSync(filePath, "utf8"));
    if (!isFeatureCollection(data)) {
      throw new Error(`Invalid GeoJSON: ${filePath}`);
    }
    return data;
  }
  if (!filePath.endsWith(".kml")) {
    throw new Error(`Unsupported format (expected .kml or .geojson): ${filePath}`);
  }
  const doc = new DOMParser().parseFromString(readFileSync(filePath, "utf8"), "text/xml");
  const geojson = kml(doc);
  if (!isFeatureCollection(geojson)) {
    throw new Error(`Invalid KML: ${filePath}`);
  }
  return geojson;
}

function isFeatureCollection(data: unknown): data is FeatureCollection {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { type?: string }).type === "FeatureCollection" &&
    Array.isArray((data as { features?: unknown }).features)
  );
}
