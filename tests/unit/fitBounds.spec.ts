import type { FeatureCollection } from "geojson";
import { describe, expect, it } from "vitest";
import { boundsOf, traceCoords } from "../../src/client/fitBounds";

const fc = (geometry: unknown): FeatureCollection => ({
  type: "FeatureCollection",
  features: [{ type: "Feature", properties: {}, geometry } as never],
});

describe("traceCoords", () => {
  it("collects LineString coordinates", () => {
    const coords = traceCoords(
      fc({
        type: "LineString",
        coordinates: [
          [0, 0],
          [1, 1],
        ],
      }),
    );
    expect(coords).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });

  it("collects Point coordinates (points of interest)", () => {
    const coords = traceCoords(
      fc({
        type: "Point",
        coordinates: [2.3, 48.86],
      }),
    );
    expect(coords).toEqual([[2.3, 48.86]]);
  });

  it("flattens MultiPolygon coordinates", () => {
    const coords = traceCoords(
      fc({
        type: "MultiPolygon",
        coordinates: [
          [
            [
              [0, 0],
              [1, 1],
            ],
          ],
          [
            [
              [2, 2],
              [3, 3],
            ],
          ],
        ],
      }),
    );
    expect(coords).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it("flattens MultiLineString and skips missing geometry", () => {
    const fc2: FeatureCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: {
            type: "MultiLineString",
            coordinates: [
              [
                [2, 2],
                [3, 3],
              ],
            ],
          },
        },
        { type: "Feature", properties: {}, geometry: null },
      ] as never,
    };
    expect(traceCoords(fc2)).toEqual([
      [2, 2],
      [3, 3],
    ]);
  });
});

describe("boundsOf", () => {
  it("computes min/max bounds", () => {
    expect(
      boundsOf([
        [1, 2],
        [3, 4],
        [0, 5],
      ]),
    ).toEqual([
      [0, 2],
      [3, 5],
    ]);
  });
});
