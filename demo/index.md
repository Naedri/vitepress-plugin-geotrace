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

## Custom button label

```md
:::geo
src: /traces/example.kml
downloadLabel: 'Download'
fullscreenLabel: 'FullscreenLabel'
:::
```

:::geo
src: /traces/example.kml
downloadLabel: 'Download'
fullscreenLabel: 'FullscreenLabel'
:::

## Hidden download and fullscreen buttons

```md
:::geo
src: /traces/example.geojson
downloadLabel: ""
fullscreenLabel: ""
:::
```

:::geo
src: /traces/example.geojson
downloadLabel: ""
fullscreenLabel: ""
:::
