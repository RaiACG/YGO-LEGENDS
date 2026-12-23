// Dec 23 backlog (itch.io, TeakOxls Dec 22): sounds that cannot load no longer stop the game from starting.
import { describe, expect, it, vi } from "vitest";
vi.mock("../../android/web/src/mods/mod-loader.js", () => ({ modAssetURL: () => null }));
const { preloadStartupAssets, assetURL } = await import("../../android/web/src/core/startup-assets.js");

const manifest = { audio: ["assets/sfx/a.wav", "assets/sfx/boss/boss-1.mp3", "assets/music/m.m4a"], images: ["assets/relics/r.webp"] };
const ok = (body = "x") => ({ ok: true, json: async () => manifest, blob: async () => new Blob([body]) });
const missing = { ok: false, status: 404 };

describe("startup sounds", () => {
  it("starts without the sounds that could not load and reports them", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let failed = null;
    const effects = await preloadStartupAssets(() => {}, {
      fetchAsset: async (path) => (path === "startup-assets.json" ? ok() : path.includes("boss") ? missing : ok()),
      makeURL: (b) => "blob:" + b.size,
      downloadOptions: { delay: async () => {} },
      onFailures: (f) => (failed = f),
    });
    expect(failed).toEqual(["assets/sfx/boss/boss-1.mp3"]);
    expect(effects).toEqual(["assets/sfx/a.wav", "assets/sfx/boss/boss-1.mp3"]);
    // A missing one plays from its own file when it is needed.
    expect(assetURL("assets/sfx/boss/boss-1.mp3")).toBe("assets/sfx/boss/boss-1.mp3");
    expect(assetURL("assets/sfx/a.wav")).toMatch(/^blob:/);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
