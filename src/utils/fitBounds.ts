import type { FeatureCollection, Position } from "geojson";

export type Bounds = [[number, number], [number, number]];

// Collect all coordinates of a GeoJSON trace (lines, polygons and points of interest)
export function traceCoords(geojson: FeatureCollection): Position[] {
  const coords: Position[] = [];
  for (const feature of geojson.features) {
    const geom = feature.geometry;
    if (!geom) continue;
    if (geom.type === "Point") {
      coords.push(geom.coordinates as Position);
    } else if (geom.type === "LineString" || geom.type === "MultiPoint") {
      coords.push(...(geom.coordinates as Position[]));
    } else if (geom.type === "MultiLineString" || geom.type === "Polygon") {
      coords.push(...(geom.coordinates.flat() as Position[]));
    } else if (geom.type === "MultiPolygon") {
      coords.push(...(geom.coordinates.flat(2) as Position[]));
    }
  }
  return coords;
}

export function boundsOf(coords: Position[]): Bounds {
  let [minLng, minLat] = coords[0];
  let [maxLng, maxLat] = coords[0];
  for (const [lng, lat] of coords) {
    minLng = Math.min(minLng, lng);
    minLat = Math.min(minLat, lat);
    maxLng = Math.max(maxLng, lng);
    maxLat = Math.max(maxLat, lat);
  }
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}
