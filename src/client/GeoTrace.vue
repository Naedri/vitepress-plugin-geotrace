<script setup lang="ts">
import type { FeatureCollection } from "geojson";
import maplibregl, { type Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { watch } from "vue";
import { onBeforeUnmount, onMounted, ref } from "vue";
import { providers } from "../config/providers";
import { downloadTrace } from "./downloadTrace";
import { boundsOf, traceCoords } from "./fitBounds";
import { useMapTheme } from "./useMapTheme";

const props = withDefaults(
  defineProps<{
    data?: FeatureCollection | string;
    sourceFile: string;
    color?: string;
    provider?: string;
    apiKey?: string;
  }>(),
  { color: "#ff6600", provider: "osm", apiKey: "" },
);

const container = ref<HTMLElement>();
let map: MapLibreMap | undefined;
const { isDark } = useMapTheme();

function tiles() {
  const preset = providers[props.provider];
  if (!preset) throw new Error(`Unknown tile provider: ${props.provider}`);
  return preset(props.apiKey || undefined);
}

let geojson: FeatureCollection | undefined =
  typeof props.data === "string"
    ? (JSON.parse(decodeURIComponent(props.data)) as FeatureCollection)
    : props.data;

// Fit map bounds to the trace geometry on load
function fitToTrace(): void {
  if (!geojson) return;
  const coords = traceCoords(geojson);
  if (coords.length) map?.fitBounds(boundsOf(coords), { padding: 40, duration: 0 });
}

function addTrace(): void {
  if (!map || !geojson || map.getSource("trace")) return;
  map.addSource("trace", { type: "geojson", data: geojson });
  map.addLayer({
    id: "trace-line",
    type: "line",
    source: "trace",
    paint: { "line-color": props.color, "line-width": 3 },
  });
}

onMounted(async () => {
  if (!container.value) return;
  // Remote GeoJSON src: fetch client-side (KML remote is refused at build time)
  if (!geojson && /^https?:\/\/.+\.geojson($|\?)/.test(props.sourceFile)) {
    geojson = (await fetch(props.sourceFile).then((r) => r.json())) as FeatureCollection;
  }
  const style = tiles();
  map = new maplibregl.Map({
    container: container.value,
    style: isDark.value ? style.dark : style.light,
  });
  map.on("load", () => {
    addTrace();
    fitToTrace();
  });
});

// Re-switch tile style when VitePress toggles dark mode
watch(isDark, (dark) => {
  const s = tiles();
  map?.setStyle(dark ? s.dark : s.light);
  map?.once("styledata", addTrace);
});

onBeforeUnmount(() => {
  map?.remove();
});

function download(): void {
  downloadTrace(props.sourceFile);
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

  border-radius: 20px;
  padding: 0 20px;
  line-height: 38px;
  font-size: 14px;

  color: var(--vp-button-alt-text);
  background-color: var(--vp-button-alt-bg);
  cursor: pointer;

  transition: all 0.2s ease;

  &:hover {
    border-color: var(--vp-button-alt-hover-border);
    color: var(--vp-button-alt-hover-text);
    background-color: var(--vp-button-alt-hover-bg);
  }
}
</style>
