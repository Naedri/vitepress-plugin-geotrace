// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import GeoTrace from "../../src/client/GeoTrace.vue";
import type { FeatureCollection } from "geojson";

// Stub the WebGL-dependent MapLibre constructor; the rest of the component runs for real
const mapStubs = {
  on: vi.fn(),
  once: vi.fn(),
  addSource: vi.fn(),
  addLayer: vi.fn(),
  fitBounds: vi.fn(),
  setStyle: vi.fn(),
  remove: vi.fn(),
};
vi.mock("maplibre-gl", () => ({
  default: { Map: vi.fn(() => mapStubs) },
}));

const fc: FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [2.29, 48.85],
          [2.35, 48.86],
        ],
      },
    },
  ],
};

describe("GeoTrace", () => {
  it("mounts with valid props", () => {
    const wrapper = mount(GeoTrace, {
      props: {
        data: fc,
        sourceFile: "/traces/exemple.geojson",
        styleJson: "%7B%22lineColor%22%3A%22%2300ccff%22%7D",
      },
    });
    expect(wrapper.find(".geotrace-map").exists()).toBe(true);
    expect(wrapper.find(".geotrace-download").text()).toContain("Download");
  });

  it("parses an encoded data string", () => {
    const wrapper = mount(GeoTrace, {
      props: { data: encodeURIComponent(JSON.stringify(fc)), sourceFile: "/traces/exemple.kml" },
    });
    expect(wrapper.find(".geotrace-map").exists()).toBe(true);
  });

  it("renders a custom download label as HTML", () => {
    const wrapper = mount(GeoTrace, {
      props: {
        data: fc,
        sourceFile: "/traces/exemple.geojson",
        downloadLabel: encodeURIComponent("<strong>Save</strong> trace"),
      },
    });
    expect(wrapper.find(".geotrace-download").html()).toContain("<strong>Save</strong> trace");
  });

  it("hides the download button when downloadLabel is empty", () => {
    const wrapper = mount(GeoTrace, {
      props: { data: fc, sourceFile: "/traces/exemple.geojson", downloadLabel: "" },
    });
    expect(wrapper.find(".geotrace-download").exists()).toBe(false);
  });
});
