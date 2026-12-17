# vitepress-plugin-geotrace

Display GeoJSON / KML / GPX traces in VitePress via a `:::geo` Markdown container, rendered with MapLibre GL.

## Features

- `:::geo` block in Markdown files
- KML and GPX converted to GeoJSON at build time (no client conversion)
- MapLibre GL rendering, OSM raster tiles (no API key)
- Dark / light theme switch, auto zoom on the trace
- Download button for the source file
- Local files only in v1

## Installation

```sh
pnpm add vitepress-plugin-geotrace
```

## Configuration

In `.vitepress/config.ts`:

- Import `geoTracePlugin`
- Register it in `markdown.config` with a `srcRoot` option (directory holding the trace files)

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

Register the component globally in `.vitepress/theme/index.ts`:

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

## Usage

```md
:::geo
src: /traces/hike.kml
lineColor: "#ff6600"
:::
```

- `src`: local path relative to `srcRoot` (`.kml`, `.gpx` or `.geojson`), required
- `lineColor`: line color, optional
- `lineWeight`: line thickness in pixels, optional
- `fillColor`: polygon fill color (defaults to the line color), optional
- `fillOpacity`: polygon fill opacity (0–1), optional

## Options

| Prop        | Type   | Required | Default   |
| ----------- | ------ | -------- | --------- |
| `src`       | string | yes      | —         |
| `lineColor` | string | no       | `#ff6600` |

## Trace styling

Global defaults go in `defineGeoConfig`; any value can be overridden per `:::geo` block, and each property can differ per theme via `light` / `dark`:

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

| Property      | Light      | Dark       |
| ------------- | ---------- | ---------- |
| `lineColor`   | `#ff6600`  | `#ff8a3d`  |
| `lineWeight`  | `3`        | `2.5`      |
| `fillColor`   | line color | line color |
| `fillOpacity` | `0.15`     | `0.25`     |

Precedence: built-in defaults < global `traceStyle` < per-block props < theme-specific values.

## Contributing

- `pnpm install`
- `pnpm test`, `pnpm lint`, `pnpm format:check`
- Demo: `pnpm exec vitepress dev demo`
- Commits trigger lint-staged; pushes run lint + format checks
