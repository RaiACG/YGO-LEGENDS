// Dec 23 backlog (itch.io, TeakOxls Dec 22): with "Preload game" on, only sound effects stay in memory as blobs.
// Music and relic art are downloaded (so the browser's cache has them) and play or show from their own paths.
import { describe, expect, it, vi } from "vitest";
vi.mock("../../android/web/src/mods/mod-loader.js", () => ({ modAssetURL: () => null }));
const { preloadStartupAssets, assetURL } = await import("../../android/web/src/core/startup-assets.js");

const manifest = { audio: ["assets/music/m.m4a", "assets/sfx/a.wav"], images: ["assets/relics/r.png", "assets/img/x.jpg"] };

describe("startup preload memory", () => {
  it("keeps only sound effects as blobs, but still downloads the rest", async () => {
    const requested = [];
    let made = 0;
    await preloadStartupAssets(() => {}, {
      fetchAsset: async (path) => {
        requested.push(path);
        return { ok: true, json: async () => manifest, blob: async () => new Blob(["x"]) };
      },
      makeURL: () => "blob:" + ++made,
    });
    expect(requested.sort()).toEqual(["assets/img/x.jpg", "assets/music/m.m4a", "assets/relics/r.png", "assets/sfx/a.wav", "startup-assets.json"]);
    expect(made).toBe(1);
    expect(assetURL("assets/sfx/a.wav")).toBe("blob:1");
    expect(assetURL("assets/music/m.m4a")).toBe("assets/music/m.m4a");
    expect(assetURL("assets/relics/r.png")).toBe("assets/relics/r.png");
  });
});
