import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { convertKml } from "../../src/build/convertKml";

const fixture = (name: string) => join(__dirname, "../fixtures", name);

describe("convertKml", () => {
  it("converts a KML fixture to a GeoJSON FeatureCollection", () => {
    const fc = convertKml(fixture("trace.kml"));
    expect(fc.type).toBe("FeatureCollection");
    expect(fc.features).toHaveLength(2);
    expect(fc.features[0].geometry?.type).toBe("LineString");
  });

  it("converts KML point placemarks to Point features with their properties", () => {
    const fc = convertKml(fixture("trace.kml"));
    const poi = fc.features.find((f) => f.geometry?.type === "Point");
    expect(poi?.properties?.name).toBe("Water point");
    expect(poi?.properties?.description).toBe("Spring water");
  });

  it("passes through an existing GeoJSON file", () => {
    const fc = convertKml(fixture("trace.geojson"));
    expect(fc.type).toBe("FeatureCollection");
    expect(fc.features).toHaveLength(2);
    expect(fc.features[0].geometry?.type).toBe("LineString");
  });

  it("throws on a missing file", () => {
    expect(() => convertKml(fixture("nope.kml"))).toThrow();
  });

  it("throws on an unsupported format", () => {
    expect(() => convertKml(fixture("trace.txt"))).toThrow(/Unsupported format/);
  });

  it("caches KML conversion by content hash", () => {
    const first = convertKml(fixture("trace.kml"));
    const second = convertKml(fixture("trace.kml"));
    expect(second).toEqual(first);
  });

  it("recovers from a corrupted cache entry", () => {
    const content = readFileSync(fixture("trace.kml"), "utf8");
    const key = createHash("sha256").update(content).digest("hex").slice(0, 16);
    const cacheFile = join(tmpdir(), "geotrace-cache", `${key}.json`);
    writeFileSync(cacheFile, "{corrupted");
    expect(convertKml(fixture("trace.kml"))).toHaveProperty("type", "FeatureCollection");
    writeFileSync(cacheFile, JSON.stringify(convertKml(fixture("trace.kml"))));
  });
});

describe("convertKml (gpx)", () => {
  it("converts a GPX fixture to a GeoJSON FeatureCollection", () => {
    const fc = convertKml(fixture("trace.gpx"));
    expect(fc.type).toBe("FeatureCollection");
    expect(fc.features).toHaveLength(2);
    expect(fc.features[0].geometry?.type).toBe("LineString");
    expect(fc.features[1].geometry?.type).toBe("Point");
  });

  it("converts GPX waypoints to Point features with their properties", () => {
    const fc = convertKml(fixture("trace.gpx"));
    const poi = fc.features.find((f) => f.geometry?.type === "Point");
    expect(poi?.properties?.name).toBe("Water point");
    expect(poi?.properties?.desc).toBe("Spring water");
  });
});
