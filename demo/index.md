# GeoTrace demo

A trace displayed from a local KML file, styled by the global `traceStyle` (green line, different shade in dark mode):

:::geo
src: /traces/exemple.kml
:::

Same trace in GeoJSON, with per-block overrides (orange line, thicker):

:::geo
src: /traces/exemple.geojson
lineColor: "#ff6600"
lineWeight: 5
:::

same trace in GPX, with a per-theme line color (blue in light mode, cyan in dark mode):

:::geo
src: /traces/exemple.gpx
light:
lineColor: "#1565c0"
dark:
lineColor: "#4fc3f7"
:::

Same trace with a custom download button label (an inline SVG icon instead of text):

:::geo
src: /traces/exemple.kml
downloadLabel: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg> Télécharger'
:::

Same trace with the download button hidden (`downloadLabel` empty):

:::geo
src: /traces/exemple.geojson
downloadLabel: ""
:::
