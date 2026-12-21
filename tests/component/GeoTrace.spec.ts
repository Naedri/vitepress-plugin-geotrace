// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import maplibregl from "maplibre-gl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GeoTrace } from "@/components";
import type { FeatureCollection } from "geojson";

// Stub the WebGL-dependent MapLibre constructor; the rest of the component runs for real
const canvasStub = { style: { cursor: "" } };
const mapStubs = {
  on: vi.fn(),
  once: vi.fn(),
  getSource: vi.fn(),
  getLayer: vi.fn(),
  setPaintProperty: vi.fn(),
  getCanvas: vi.fn(() => canvasStub),
  addSource: vi.fn(),
  addLayer: vi.fn(),
  fitBounds: vi.fn(),
  setStyle: vi.fn(),
  remove: vi.fn(),
  resize: vi.fn(),
};
const popupStub = {
  setLngLat: vi.fn().mockReturnThis(),
  setDOMContent: vi.fn().mockReturnThis(),
  addTo: vi.fn().mockReturnThis(),
};
vi.mock("maplibre-gl", () => ({
  default: { Map: vi.fn(() => mapStubs), Popup: vi.fn(() => popupStub) },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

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
        sourceFile: "/traces/example.geojson",
        styleJson: "%7B%22lineColor%22%3A%22%2300ccff%22%7D",
      },
    });
    expect(wrapper.find(".geotrace-map").exists()).toBe(true);
    expect(wrapper.find(".geotrace-download").exists()).toBe(true);
    expect(wrapper.find(".geotrace-fullscreen").exists()).toBe(true);
  });

  it("parses an encoded data string", () => {
    const wrapper = mount(GeoTrace, {
      props: { data: encodeURIComponent(JSON.stringify(fc)), sourceFile: "/traces/example.kml" },
    });
    expect(wrapper.find(".geotrace-map").exists()).toBe(true);
  });

  it("renders a custom download label as HTML", () => {
    const wrapper = mount(GeoTrace, {
      props: {
        data: fc,
        sourceFile: "/traces/example.geojson",
        downloadLabel: encodeURIComponent("<strong>Save</strong> trace"),
      },
    });
    expect(wrapper.find(".geotrace-download").html()).toContain("<strong>Save</strong> trace");
  });

  it("renders a custom fullscreen label as HTML", () => {
    const wrapper = mount(GeoTrace, {
      props: {
        data: fc,
        sourceFile: "/traces/example.geojson",
        fullscreenLabel: encodeURIComponent("<strong>Full</strong> screen"),
      },
    });
    expect(wrapper.find(".geotrace-fullscreen").html()).toContain("<strong>Full</strong> screen");
  });

  it("hides the download button when downloadLabel is empty", () => {
    const wrapper = mount(GeoTrace, {
      props: { data: fc, sourceFile: "/traces/example.geojson", downloadLabel: "" },
    });
    expect(wrapper.find(".geotrace-download").exists()).toBe(false);
  });

  it("hides the fullscreen button when fullscreenLabel is empty", () => {
    const wrapper = mount(GeoTrace, {
      props: { data: fc, sourceFile: "/traces/example.geojson", fullscreenLabel: "" },
    });
    expect(wrapper.find(".geotrace-fullscreen").exists()).toBe(false);
  });

  it("uses the map element for MapLibre and the wrapper for fullscreen", async () => {
    const wrapper = mount(GeoTrace, {
      props: { data: fc, sourceFile: "/traces/example.geojson" },
    });
    const root = wrapper.find(".geotrace");
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(root.element, "requestFullscreen", {
      value: requestFullscreen,
      configurable: true,
    });
    Object.defineProperty(document, "fullscreenElement", {
      value: null,
      configurable: true,
    });

    try {
      expect(vi.mocked(maplibregl.Map).mock.calls[0][0].container).toBe(
        wrapper.find(".geotrace-map").element,
      );
      await wrapper.find(".geotrace-fullscreen").trigger("click");
      expect(requestFullscreen).toHaveBeenCalledOnce();
    } finally {
      wrapper.unmount();
      Reflect.deleteProperty(document, "fullscreenElement");
    }
  });

  it("toggles a CSS fullscreen fallback when the Fullscreen API is unavailable", async () => {
    const wrapper = mount(GeoTrace, {
      props: { data: fc, sourceFile: "/traces/example.geojson" },
    });
    const button = wrapper.find(".geotrace-fullscreen");

    await button.trigger("click");
    expect(wrapper.find(".geotrace").classes()).toContain("geotrace--pseudo-fullscreen");
    expect(button.attributes("title")).toBe("Exit fullscreen");
    expect(mapStubs.resize).toHaveBeenCalled();

    await button.trigger("click");
    expect(wrapper.find(".geotrace").classes()).not.toContain("geotrace--pseudo-fullscreen");
    expect(button.attributes("title")).toBe("Enter fullscreen");
  });

  it("renders points of interest as a circle layer with a name popup", () => {
    const poiFc: FeatureCollection = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { name: "Water point", description: "Spring water" },
          geometry: { type: "Point", coordinates: [2.3, 48.86] },
        },
      ],
    };
    mount(GeoTrace, { props: { data: poiFc, sourceFile: "/traces/example.geojson" } });

    // Simulate the map load so the trace layers are added
    const load = mapStubs.on.mock.calls.find((c) => c[0] === "load");
    load?.[1]();
    expect(mapStubs.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({ id: "trace-pois", type: "circle" }),
    );

    // Simulate a click on the point of interest: opens the popup
    const click = mapStubs.on.mock.calls.find((c) => c[0] === "click" && c[1] === "trace-pois");
    click?.[2]({
      features: [{ id: 0, properties: { name: "Water point", description: "Spring water" } }],
      lngLat: { lng: 2.3, lat: 48.86 },
    });
    expect(popupStub.addTo).toHaveBeenCalled();
    const content = popupStub.setDOMContent.mock.calls[0][0] as HTMLElement;
    expect(content.textContent).toContain("Water point");
    expect(content.textContent).toContain("Spring water");
  });

  it("sets a pointer cursor when hovering a point of interest", () => {
    mount(GeoTrace, { props: { data: fc, sourceFile: "/traces/example.geojson" } });

    const enter = mapStubs.on.mock.calls.find(
      (c) => c[0] === "mouseenter" && c[1] === "trace-pois",
    );
    enter?.[2]({});
    expect(canvasStub.style.cursor).toBe("pointer");

    const leave = mapStubs.on.mock.calls.find(
      (c) => c[0] === "mouseleave" && c[1] === "trace-pois",
    );
    leave?.[2]({});
    expect(canvasStub.style.cursor).toBe("");
  });
});
