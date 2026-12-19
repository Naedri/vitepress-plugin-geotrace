# GeoTrace demo

Points of interest (placemarks, waypoints) appear as markers — click one to read its name.

## KML trace with the global `traceStyle`

```md
:::geo
src: /traces/example.kml
:::
```

:::geo
src: /traces/example.kml
:::

## GeoJSON with per-block style overrides

```md
:::geo
src: /traces/example.geojson
lineColor: "#ff6600"
lineWeight: 5
:::
```

:::geo
src: /traces/example.geojson
lineColor: "#ff6600"
lineWeight: 5
:::

## GPX with per-theme line colors

```md
:::geo
src: /traces/example.gpx
light:
lineColor: "#1565c0"
dark:
lineColor: "#4fc3f7"
:::
```

:::geo
src: /traces/example.gpx
light:
lineColor: "#1565c0"
dark:
lineColor: "#4fc3f7"
:::

## Custom download button label (inline SVG icon)

```md
:::geo
src: /traces/example.kml
downloadLabel: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg> Télécharger'
:::
```

:::geo
src: /traces/example.kml
downloadLabel: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg> Télécharger'
:::

## Hidden download button (`downloadLabel` empty)

```md
:::geo
src: /traces/example.geojson
downloadLabel: ""
:::
```

:::geo
src: /traces/example.geojson
downloadLabel: ""
:::
