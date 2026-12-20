# vitepress-plugin-geotrace

Display GeoJSON / KML / GPX traces in VitePress via a `:::geo` Markdown container, rendered with MapLibre GL.

## Features

- `:::geo` block in Markdown files
- KML and GPX converted to GeoJSON at build time (no client conversion)
- MapLibre GL rendering, OSM raster tiles (no API key)
- Dark / light theme switch, auto zoom on the trace
- Points of interest (KML placemarks, GPX waypoints, GeoJSON `Point` features) shown as markers; click one to read its name and description
- Download button for the source file (icon by default)
- Fullscreen toggle button for the map (icon by default)
- Local files only in v1

## Installation

```sh
pnpm add vitepress-plugin-geotrace
```

## Configuration

### Register the markdown plugin

In `.vitepress/config.ts`, import `geoTracePlugin` and register it in `markdown.config` with a `srcRoot` option (the directory holding the trace files).

> The map provider API key (if any) is embedded in the built pages and visible to
> every visitor — client-side maps require it. Restrict it by domain/referrer in
> your provider's console.

```ts
import { geoTracePlugin } from "vitepress-plugin-geotrace";

export default defineConfig({
  markdown: {
    config: (md) => geoTracePlugin(md, { srcRoot: "./public" }),
  },
});
```

### Map providers

Pick a tile provider with `provider` in `defineGeoConfig` (default: `osm`).
The supported providers, their documentation URLs and their required credits are
declared in [`provider.ts`](./src/config/provider.ts):

| Provider      | Light                        | Dark                      | API key | Documentation                                                                              |
| ------------- | ---------------------------- | ------------------------- | ------- | ------------------------------------------------------------------------------------------ |
| `osm`         | OpenStreetMap                | CARTO Dark Matter         | no      | [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/)                    |
| `osm-tinted`  | OpenStreetMap                | OSM dimmed/desaturated    | no      | [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/)                    |
| `carto`       | CARTO Positron               | CARTO Dark Matter         | no      | [CARTO basemaps](https://carto.com/basemaps/)                                              |
| `esri`        | Esri Light Gray Canvas       | Esri Dark Gray Canvas     | no      | [Esri attribution](https://developers.arcgis.com/documentation/esri-and-data-attribution/) |
| `openfreemap` | OpenFreeMap Liberty (vector) | OpenFreeMap Dark (vector) | no      | [OpenFreeMap](https://openfreemap.org/)                                                    |
| `maptiler`    | MapTiler Streets             | MapTiler Dark             | yes     | [MapTiler credits](https://www.maptiler.com/copyright/)                                    |

Keyless providers still require attribution (embedded in the styles, see `Attribution`);
the CARTO and Esri free tiers are rate-limited. `osm-tinted` is a tint of standard tiles,
not a true dark style. `maptiler` reads its key from `apiKeyEnv`.

### Storing the API key in a .env file

Only needed for providers that require a key (e.g. `maptiler`); keyless providers don't need it.

1. Create a `.env` file at the project root (gitignored, see [.env.example](./.env.example)):

   ```env
   MAPTILER_KEY=your_key_here
   ```

2. Load it at the top of `.vitepress/config.ts` and point `apiKeyEnv` to the variable name:

   ```diff
   +import { loadEnv } from "vite";
    import { geoTracePlugin } from "vitepress-plugin-geotrace";

   +Object.assign(process.env, loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), ""));

    export default defineConfig({
      markdown: {
   -    config: (md) => geoTracePlugin(md, { srcRoot: "./public" }),
   +    config: (md) =>
   +      geoTracePlugin(md, {
   +        srcRoot: "./public",
   +        geoConfig: defineGeoConfig({ provider: "maptiler", apiKeyEnv: "MAPTILER_KEY" }),
   +      }),
      },
   });
   ```

### Register the component

In `.vitepress/theme/index.ts`:

```ts
import DefaultTheme from "vitepress/theme";
import { GeoTrace } from "vitepress-plugin-geotrace";
import "vitepress-plugin-geotrace/style.css";

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("GeoTrace", GeoTrace);
  },
};
```

### Global trace styling

Set site-wide defaults with `defineGeoConfig` and its `traceStyle` option. Any property can also vary per theme via `light` / `dark` sub-objects:

```ts
geoConfig: defineGeoConfig({
  srcRoot: "./public",
  traceStyle: {
    lineColor: "#ff6600",
    lineWeight: 3,
    fillColor: "#ff6600",
    fillOpacity: 0.15,
    dark: {
      lineColor: "#ff8a3d",
      lineWeight: 2.5,
      fillOpacity: 0.25,
    },
  },
});
```

Built-in defaults (slightly different per theme so traces read well on both):

| Property         | Light      | Dark       |
| ---------------- | ---------- | ---------- |
| `lineColor`      | `#ff6600`  | `#ff8a3d`  |
| `lineWeight`     | `3`        | `2.5`      |
| `fillColor`      | line color | line color |
| `fillOpacity`    | `0.15`     | `0.25`     |
| `poiStrokeColor` | `#ffffff`  | `#ffffff`  |

## Usage

### Basic syntax

```md
:::geo
src: /traces/hike.kml
lineColor: "#ff6600"
:::
```

### Available properties

| Prop              | Type   | Required | Default         |
| ----------------- | ------ | -------- | --------------- |
| `src`             | string | yes      | —               |
| `lineColor`       | string | no       | `#ff6600`       |
| `lineWeight`      | number | no       | `3`             |
| `fillColor`       | string | no       | line color      |
| `fillOpacity`     | number | no       | `0.15`          |
| `poiStrokeColor`  | string | no       | `#ffffff`       |
| `downloadLabel`   | string | no       | download icon   |
| `fullscreenLabel` | string | no       | fullscreen icon |

- `src`: local path relative to `srcRoot` (`.kml`, `.gpx` or `.geojson`)
- `lineWeight`: line thickness in pixels
- `fillColor`: polygon fill color
- `fillOpacity`: polygon fill opacity (0–1)
- `poiStrokeColor`: point-of-interest marker stroke color
- `downloadLabel`: download button content; plain text or raw HTML (e.g. an inline `<svg>` icon), an empty string hides the button. Defaults to a download icon.
- `fullscreenLabel`: fullscreen toggle button content; plain text or raw HTML (e.g. an inline `<svg>` icon), an empty string hides the button. Defaults to a fullscreen icon.

### Customizing the download and fullscreen buttons

Set site-wide labels with `downloadLabel` and `fullscreenLabel` in `defineGeoConfig`, or per block in the `:::geo` container (the block value wins). The values can be plain text or HTML, so you can use text instead of icons. An empty string removes the button entirely:

```ts
geoConfig: defineGeoConfig({
  downloadLabel: "Télécharger la trace",
  fullscreenLabel: "Plein écran",
});
```

```md
:::geo
src: /traces/hike.kml
downloadLabel: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg> Télécharger'
fullscreenLabel: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg> Plein écran'
:::
```

```md
:::geo
src: /traces/hike.kml
downloadLabel: ""
fullscreenLabel: ""
:::
```

### Overriding the global style per block

Any property defined in `traceStyle` can be overridden for a single block by passing it directly in the `:::geo` container, as shown above with `lineColor`. This override applies only to that block, regardless of theme.

## Style precedence

When a value is resolved for a trace, this order applies (lowest to highest priority):

1. Built-in defaults
2. Global `traceStyle` (from `defineGeoConfig`)
3. Per-block props (in the `:::geo` container)
4. Theme-specific values (`light` / `dark`), applied on top of whichever level defined them

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup instructions, the development workflow, and how to submit a pull request.
