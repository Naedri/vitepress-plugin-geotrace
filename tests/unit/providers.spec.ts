import { describe, expect, it, vi } from "vitest";
import { defineGeoConfig } from "../../src/config/defineGeoConfig";
import { providers } from "../../src/config/providers";

describe("defineGeoConfig", () => {
  it("resolves the API key from the environment", () => {
    process.env.TEST_GEO_KEY = "abc123";
    expect(defineGeoConfig({ provider: "maptiler", apiKeyEnv: "TEST_GEO_KEY" }).apiKey).toBe(
      "abc123",
    );
    delete process.env.TEST_GEO_KEY;
  });

  it("warns when the env var is missing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    defineGeoConfig({ apiKeyEnv: "TEST_GEO_MISSING" });
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/not set/));
    warn.mockRestore();
  });

  it("passes through a keyless config", () => {
    expect(defineGeoConfig({}).apiKey).toBeUndefined();
  });
});

describe("providers", () => {
  it("osm works without an API key", () => {
    const style = providers.osm();
    expect(style.light.sources).toBeTruthy();
    expect(style.dark.sources).toBeTruthy();
  });

  it("maptiler templates the API key into tile URLs", () => {
    const style = providers.maptiler("secret");
    const source = Object.values(style.light.sources)[0] as { tiles: string[] };
    expect(source.tiles[0]).toContain("key=secret");
  });

  it("has a style for every provider", () => {
    for (const make of Object.values(providers)) {
      const s = make("k");
      expect(s.light.version).toBe(8);
      expect(s.dark.version).toBe(8);
    }
  });
});
