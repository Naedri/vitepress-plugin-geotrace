import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FeatureCollection } from "geojson";
import { DOMParser } from "@xmldom/xmldom";
import { kml, gpx } from "@tmcw/togeojson";

// Disk cache for KML conversions, keyed by file content hash
const CACHE_DIR = join(tmpdir(), "geotrace-cache");

function readCache(key: string): FeatureCollection | undefined {
  const path = join(CACHE_DIR, `${key}.json`);
  if (!existsSync(path)) return undefined;
  return JSON.parse(readFileSync(path, "utf8")) as FeatureCollection;
}

function writeCache(key: string, data: FeatureCollection): void {
  try {
    mkdirSync(CACHE_DIR, { recursive: true });
    writeFileSync(join(CACHE_DIR, `${key}.json`), JSON.stringify(data));
  } catch {
    // Cache write is best-effort; conversion result is still returned
  }
}

// Convert a local KML file to GeoJSON, cached by content hash; passthrough if already GeoJSON
export function convertKml(filePath: string): FeatureCollection {
  if (filePath.endsWith(".geojson")) {
    const data: unknown = JSON.parse(readFileSync(filePath, "utf8"));
    if (!isFeatureCollection(data)) {
      throw new Error(`Invalid GeoJSON: ${filePath}`);
    }
    return data;
  }
  if (!filePath.endsWith(".kml") && !filePath.endsWith(".gpx")) {
    throw new Error(`Unsupported format (expected .kml, .gpx or .geojson): ${filePath}`);
  }
  const content = readFileSync(filePath, "utf8");
  const key = createHash("sha256").update(content).digest("hex").slice(0, 16);
  const cached = readCache(key);
  if (cached) return cached;
  const doc = new DOMParser().parseFromString(content, "text/xml");
  const geojson = filePath.endsWith(".gpx") ? gpx(doc) : kml(doc);
  if (!isFeatureCollection(geojson)) {
    throw new Error(`Invalid ${filePath.endsWith(".gpx") ? "GPX" : "KML"}: ${filePath}`);
  }
  writeCache(key, geojson);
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
