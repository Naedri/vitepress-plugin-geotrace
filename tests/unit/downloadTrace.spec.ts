// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { downloadTrace } from "@/utils";

// Capture the anchor created by downloadTrace to assert on href/download
const anchors: HTMLAnchorElement[] = [];
let clickSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  anchors.length = 0;
  vi.restoreAllMocks();
  const createElement = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
    const el = createElement(tag);
    if (tag === "a") anchors.push(el as HTMLAnchorElement);
    return el;
  });
  clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  URL.createObjectURL = vi.fn(() => "blob:mock");
  URL.revokeObjectURL = vi.fn();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(["trace"])) }),
  );
});

describe("downloadTrace", () => {
  it("downloads a local file with its original filename", async () => {
    await downloadTrace("/traces/example.gpx");
    expect(fetch).toHaveBeenCalledWith("/traces/example.gpx");
    expect(anchors).toHaveLength(1);
    expect(anchors[0].href).toBe("blob:mock");
    expect(anchors[0].download).toBe("example.gpx");
    expect(clickSpy).toHaveBeenCalled();
  });

  it("resolves local paths against the site base", async () => {
    import.meta.env.BASE_URL = "/repo/";
    await downloadTrace("/traces/example.kml");
    expect(fetch).toHaveBeenCalledWith("/repo/traces/example.kml");
    import.meta.env.BASE_URL = "/";
  });

  it("keeps remote URLs as-is", async () => {
    await downloadTrace("https://example.com/trace.geojson");
    expect(fetch).toHaveBeenCalledWith("https://example.com/trace.geojson");
    expect(anchors[0].download).toBe("trace.geojson");
  });

  it("refuses to download an error page", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
    } as Response);
    await expect(downloadTrace("/traces/missing.gpx")).rejects.toThrow("404");
    expect(clickSpy).not.toHaveBeenCalled();
  });
});
