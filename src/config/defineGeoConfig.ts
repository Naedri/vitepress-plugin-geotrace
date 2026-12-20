// Global geo config helper: resolves the API key from the environment at config time.
// Usage in .vitepress/config.ts:
//   geoConfig: defineGeoConfig({ provider: 'maptiler', apiKeyEnv: 'MAPTILER_KEY' })
// For .env files, load them with Vite's loadEnv in the config (see README).
import type { TraceStyle } from "./traceStyle";
import { assertValidTraceStyle } from "./traceStyle";
export interface GeoConfig {
  provider?: string;
  apiKeyEnv?: string;
  // Default trace appearance for all :::geo blocks (overridable per block)
  traceStyle?: TraceStyle;
  // Download button content (plain text or HTML); empty string hides the button
  downloadLabel?: string;
  // Fullscreen button content (plain text or HTML); empty string hides the button
  fullscreenLabel?: string;
}

export function defineGeoConfig(config: GeoConfig): GeoConfig & { apiKey?: string } {
  if (config.traceStyle) assertValidTraceStyle(config.traceStyle, "defineGeoConfig");
  const apiKey = config.apiKeyEnv ? process.env[config.apiKeyEnv] : undefined;
  if (config.apiKeyEnv && !apiKey) {
    console.warn(`defineGeoConfig: environment variable ${config.apiKeyEnv} is not set`);
  }
  return { ...config, apiKey };
}
