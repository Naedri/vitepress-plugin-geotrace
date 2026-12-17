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

Same trace in GPX, with a per-theme line color (blue in light mode, cyan in dark mode):

:::geo
src: /traces/exemple.gpx
light:
lineColor: "#1565c0"
dark:
lineColor: "#4fc3f7"
:::
