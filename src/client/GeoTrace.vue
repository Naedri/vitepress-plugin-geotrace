<script setup lang="ts">
import type { FeatureCollection } from "geojson";
import maplibregl, { type Map as MapLibreMap, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { boundsOf, traceCoords } from "./bounds";
import { onBeforeUnmount, onMounted, ref } from "vue";

const props = withDefaults(
  defineProps<{
    data: FeatureCollection | string;
    sourceFile: string;
    color?: string;
  }>(),
  { color: "#ff6600" },
);

const TILES_LIGHT: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};
const TILES_DARK: StyleSpecification = {
  version: 8,
  sources: {
    dark: {
      type: "raster",
      tiles: ["https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"],
      attribution: "© OpenStreetMap contributors, © CARTO",
    },
  },
  layers: [{ id: "dark", type: "raster", source: "dark" }],
};

const container = ref<HTMLElement>();
let map: MapLibreMap | undefined;
let observer: MutationObserver | undefined;

const geojson =
  typeof props.data === "string"
    ? (JSON.parse(decodeURIComponent(props.data)) as FeatureCollection)
    : props.data;

// Fit map bounds to the trace geometry on load
function fitToTrace(): void {
  const coords = traceCoords(geojson);
  if (coords.length) map?.fitBounds(boundsOf(coords), { padding: 40, duration: 0 });
}

function addTrace(): void {
  if (!map || map.getSource("trace")) return;
  map.addSource("trace", { type: "geojson", data: geojson });
  map.addLayer({
    id: "trace-line",
    type: "line",
    source: "trace",
    paint: { "line-color": props.color, "line-width": 3 },
  });
}

function isDark(): boolean {
  return document.documentElement.classList.contains("dark");
}

onMounted(() => {
  if (!container.value) return;
  map = new maplibregl.Map({
    container: container.value,
    style: isDark() ? TILES_DARK : TILES_LIGHT,
  });
  map.on("load", () => {
    addTrace();
    fitToTrace();
  });
  // Re-switch tile style when VitePress toggles dark mode
  observer = new MutationObserver(() => {
    map?.setStyle(isDark() ? TILES_DARK : TILES_LIGHT);
    map?.once("styledata", addTrace);
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
});

onBeforeUnmount(() => {
  observer?.disconnect();
  map?.remove();
});

function download(): void {
  const a = document.createElement("a");
  a.href = props.sourceFile;
  a.download = props.sourceFile.split("/").pop() ?? "trace";
  a.click();
}
</script>

<template>
  <div class="geotrace">
    <div ref="container" class="geotrace-map" />
    <button class="geotrace-download" type="button" @click="download">Download trace</button>
  </div>
</template>

<style scoped>
.geotrace {
  position: relative;
}
.geotrace-map {
  height: 400px;
  width: 100%;
}
.geotrace-download {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  padding: 4px 10px;
  cursor: pointer;
}
</style>
