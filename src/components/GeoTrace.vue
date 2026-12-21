<script setup lang="ts">
import type { FeatureCollection } from "geojson";
import maplibregl, {
  type Map as MapLibreMap,
  type DataDrivenPropertyValueSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { watch } from "vue";
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { providers, resolveTraceStyle, type Provider, type TraceStyle } from "@/config";
import { downloadTrace, boundsOf, traceCoords } from "@/utils";
import { useMapTheme } from "@/composables";
import { DownloadIcon, FullscreenIcon } from "@/components/icons";

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => void;
};
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
  webkitCancelFullScreen?: () => void;
};

const props = withDefaults(
  defineProps<{
    data?: FeatureCollection | string;
    sourceFile: string;
    lineColor?: string;
    provider?: string;
    apiKey?: string;
    // Build-time resolved style (global defaults merged with per-block overrides), JSON-encoded
    styleJson?: string;
    // Download button content (plain text or HTML); undefined = default icon, empty string hides the button
    downloadLabel?: string;
    // Fullscreen button content (plain text or HTML); undefined = default icon, empty string hides the button
    fullscreenLabel?: string;
  }>(),
  {
    provider: "osm",
    apiKey: "",
    styleJson: "",
    lineColor: "",
  },
);

const container = ref<HTMLElement>();
const mapContainer = ref<HTMLElement>();
const isFullscreen = ref(false);
const isPseudoFullscreen = ref(false);
let map: MapLibreMap | undefined;
const { isDark } = useMapTheme();

// Labels arrive percent-encoded from the markdown container
// undefined = show default icon component, "" = hide button, string = custom HTML content
const downloadLabel = computed(() =>
  props.downloadLabel ? decodeURIComponent(props.downloadLabel) : "",
);
const fullscreenLabel = computed(() =>
  props.fullscreenLabel ? decodeURIComponent(props.fullscreenLabel) : "",
);
const showDownloadButton = computed(() => props.downloadLabel !== "");
const showFullscreenButton = computed(() => props.fullscreenLabel !== "");
const useDownloadIcon = computed(() => props.downloadLabel === undefined);
const useFullscreenIcon = computed(() => props.fullscreenLabel === undefined);

const traceStyle: TraceStyle = props.styleJson
  ? (JSON.parse(decodeURIComponent(props.styleJson)) as TraceStyle)
  : {};
// Resolved style for the current theme
const styleForTheme = () =>
  resolveTraceStyle(
    { ...(props.lineColor ? { lineColor: props.lineColor } : {}), ...traceStyle },
    isDark.value,
  );

function tiles() {
  const preset = providers[props.provider as Provider];
  if (!preset) throw new Error(`Unknown tile provider: ${props.provider}`);
  return preset(props.apiKey || undefined);
}

const loadError = ref(false);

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
  const style = styleForTheme();
  map.addSource("trace", { type: "geojson", data: geojson });
  map.addLayer({
    id: "trace-fill",
    type: "fill",
    source: "trace",
    paint: { "fill-color": style.fillColor, "fill-opacity": style.fillOpacity },
    filter: ["in", "$type", "Polygon", "MultiPolygon"],
  });
  map.addLayer({
    id: "trace-line",
    type: "line",
    source: "trace",
    paint: { "line-color": style.lineColor, "line-width": style.lineWeight },
  });
  // POI markers as circle layer (no sprite assets, theme-switch safe)
  const poiRadius: DataDrivenPropertyValueSpecification<number> = [
    "interpolate",
    ["linear"],
    ["zoom"],
    5,
    4,
    12,
    6,
    16,
    8,
  ];
  map.addLayer({
    id: "trace-pois",
    type: "circle",
    source: "trace",
    filter: ["==", "$type", "Point"],
    paint: {
      "circle-color": style.lineColor,
      "circle-radius": poiRadius,
      "circle-stroke-width": 2,
      "circle-stroke-color": style.poiStrokeColor,
    },
  });
}

function applyStyle(): void {
  if (!map) return;
  const style = styleForTheme();
  if (map.getLayer("trace-fill")) {
    map.setPaintProperty("trace-fill", "fill-color", style.fillColor);
    map.setPaintProperty("trace-fill", "fill-opacity", style.fillOpacity);
  }
  if (map.getLayer("trace-line")) {
    map.setPaintProperty("trace-line", "line-color", style.lineColor);
    map.setPaintProperty("trace-line", "line-width", style.lineWeight);
  }
  if (map.getLayer("trace-pois")) {
    map.setPaintProperty("trace-pois", "circle-color", style.lineColor);
    map.setPaintProperty("trace-pois", "circle-stroke-color", style.poiStrokeColor);
  }
}

onMounted(async () => {
  if (!container.value || !mapContainer.value) return;
  // Remote GeoJSON src: fetch client-side (KML remote is refused at build time)
  if (!geojson && /^https?:\/\/.+\.geojson($|\?)/.test(props.sourceFile)) {
    try {
      geojson = (await (await fetch(props.sourceFile)).json()) as FeatureCollection;
    } catch {
      loadError.value = true;
      return;
    }
  }
  const style = tiles();
  const mapInstance = new maplibregl.Map({
    container: mapContainer.value,
    style: isDark.value ? style.dark : style.light,
  });
  // Hover a point of interest: pointer cursor
  mapInstance.on("mouseenter", "trace-pois", () => {
    mapInstance.getCanvas().style.cursor = "pointer";
  });
  mapInstance.on("mouseleave", "trace-pois", () => {
    mapInstance.getCanvas().style.cursor = "";
  });
  // Click a point of interest to read its name/description (text-only, no HTML injection)
  mapInstance.on("click", "trace-pois", (e) => {
    const props = e.features?.[0]?.properties ?? {};
    const lines = [props.name, props.description ?? props.desc].filter(
      (v): v is string => typeof v === "string" && v.length > 0,
    );
    if (!lines.length) return;
    const content = document.createElement("div");
    content.replaceChildren(
      ...lines.map((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        return p;
      }),
    );
    new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(content).addTo(mapInstance);
  });
  mapInstance.on("load", () => {
    addTrace();
    fitToTrace();
  });
  map = mapInstance;

  // Listen for native and WebKit fullscreen changes
  document.addEventListener("fullscreenchange", handleFullscreenChange);
  document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
});

// Re-switch tile style when VitePress toggles dark mode
watch(isDark, (dark) => {
  const s = tiles();
  map?.setStyle(dark ? s.dark : s.light);
  map?.once("styledata", () => {
    addTrace();
    applyStyle();
  });
});

onBeforeUnmount(() => {
  map?.remove();
  document.removeEventListener("fullscreenchange", handleFullscreenChange);
  document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
});

async function download(): Promise<void> {
  try {
    await downloadTrace(props.sourceFile);
  } catch (err) {
    console.error("Download failed:", err);
  }
}

function getFullscreenElement(): Element | null | undefined {
  return document.fullscreenElement || (document as FullscreenDocument).webkitFullscreenElement;
}

function handleFullscreenChange(): void {
  isFullscreen.value = getFullscreenElement() === container.value || isPseudoFullscreen.value;
  map?.resize();
}

async function togglePseudoFullscreen(): Promise<void> {
  isPseudoFullscreen.value = !isPseudoFullscreen.value;
  isFullscreen.value = isPseudoFullscreen.value;
  await nextTick();
  map?.resize();
}

async function toggleFullscreen(): Promise<void> {
  const element = container.value as FullscreenElement | undefined;
  if (!element) return;
  const doc = document as FullscreenDocument;
  const fullscreenElement = getFullscreenElement();

  if (isPseudoFullscreen.value) {
    await togglePseudoFullscreen();
    return;
  }

  try {
    if (fullscreenElement) {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen();
      } else {
        doc.webkitCancelFullScreen?.();
      }
    } else if (element.requestFullscreen) {
      await element.requestFullscreen();
    } else if (element.webkitRequestFullscreen) {
      element.webkitRequestFullscreen();
    } else {
      await togglePseudoFullscreen();
    }
  } catch (err) {
    console.error("Fullscreen toggle failed:", err);
    if (!fullscreenElement) await togglePseudoFullscreen();
  }
}
</script>

<template>
  <div
    ref="container"
    class="geotrace"
    :class="{
      'geotrace--fullscreen': isFullscreen,
      'geotrace--pseudo-fullscreen': isPseudoFullscreen,
    }"
  >
    <p v-if="loadError" class="geotrace-error">Failed to load trace: {{ sourceFile }}</p>
    <div v-else ref="mapContainer" class="geotrace-map" />
    <div class="geotrace-controls">
      <button
        v-if="showFullscreenButton"
        class="geotrace-fullscreen"
        type="button"
        :title="isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'"
        @click="toggleFullscreen"
      >
        <FullscreenIcon v-if="useFullscreenIcon" />
        <span v-else v-html="fullscreenLabel" />
      </button>
      <button
        v-if="showDownloadButton && !sourceFile.startsWith('http')"
        class="geotrace-download"
        type="button"
        @click="download"
      >
        <DownloadIcon v-if="useDownloadIcon" />
        <span v-else v-html="downloadLabel" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.geotrace {
  position: relative;
}
.geotrace--fullscreen {
  width: 100vw;
  height: 100vh;
}
.geotrace--pseudo-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 1000;
}
.geotrace--fullscreen .geotrace-map {
  height: 100vh;
}
.geotrace-map {
  height: 400px;
  width: 100%;
}
.geotrace-error {
  height: 400px;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--vp-c-text-2);
}
.geotrace-controls {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;

  display: flex;
  gap: 8px;
}
.geotrace-download,
.geotrace-fullscreen {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;

  border-radius: 20px;
  padding: 0 12px;
  line-height: 38px;
  font-size: 14px;
  min-width: 38px;

  color: var(--vp-button-alt-text);
  background-color: var(--vp-button-alt-bg);
  cursor: pointer;

  transition:
    color 0.2s ease,
    background-color 0.2s ease,
    border-color 0.2s ease;

  &:hover {
    border-color: var(--vp-button-alt-hover-border);
    color: var(--vp-button-alt-hover-text);
    background-color: var(--vp-button-alt-hover-bg);
  }
}

/* Label content is injected via v-html, outside the scoped styles */
.geotrace-download :deep(svg),
.geotrace-fullscreen :deep(svg) {
  flex-shrink: 0;
  margin: 2px;
}

/* Cancel VitePress summary margin on the attribution info icon */
.geotrace :deep(.maplibregl-ctrl-attrib-button) {
  margin: 0;
}

/* POI popup: compact box, VitePress article theme */
.geotrace :deep(.maplibregl-popup) {
  font-family: inherit;
}
.geotrace :deep(.maplibregl-popup-content) {
  max-width: 220px;
  padding: 8px 12px;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.5;
}
.geotrace :deep(.maplibregl-popup-content p) {
  margin: 0 0 4px;
}
.geotrace :deep(.maplibregl-popup-content p:last-child) {
  margin-bottom: 0;
}
.geotrace :deep(.maplibregl-popup-close-button) {
  color: var(--vp-c-text-2);
  font-size: 18px;
}
</style>
