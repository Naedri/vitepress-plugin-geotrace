// Global geo config helper: resolves the API key from the environment at config time.
// Usage in .vitepress/config.ts:
//   geoConfig: defineGeoConfig({ provider: 'maptiler', apiKeyEnv: 'MAPTILER_KEY' })
export interface GeoConfig {
  provider?: string;
  apiKeyEnv?: string;
}

export function defineGeoConfig(config: GeoConfig): GeoConfig & { apiKey?: string } {
  const apiKey = config.apiKeyEnv ? process.env[config.apiKeyEnv] : undefined;
  if (config.apiKeyEnv && !apiKey) {
    throw new Error(`defineGeoConfig: environment variable ${config.apiKeyEnv} is not set`);
  }
  return { ...config, apiKey };
}
