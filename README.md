# vitepress-plugin-geotrace

Display GeoJSON / KML traces in VitePress via a `:::geo` Markdown container, rendered with MapLibre GL.

## Features

- `:::geo` block in Markdown files
- KML converted to GeoJSON at build time (no client conversion)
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
color: "#ff6600"
:::
```

- `src`: local path relative to `srcRoot` (`.kml` or `.geojson`), required
- `color`: line color, optional

## Options

| Prop    | Type   | Required | Default   |
| ------- | ------ | -------- | --------- |
| `src`   | string | yes      | —         |
| `color` | string | no       | `#ff6600` |

## Contributing

- `pnpm install`
- `pnpm test`, `pnpm lint`, `pnpm format:check`
- Demo: `pnpm exec vitepress dev demo`
- Commits trigger lint-staged; pushes run lint + format checks
