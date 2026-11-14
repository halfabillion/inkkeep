import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  MAX_SELECTION_CHARS,
  SELECTION_KEY,
  normaliseSelection,
  originOnly,
  parsePending,
  watchSelections,
} from "../src/lib/extension-bridge";

describe("extension bridge", () => {
  it("normalises and caps selections", () => {
    expect(normaliseSelection("  a\r\nb  ")).toBe("a\nb");
    expect(normaliseSelection("   ")).toBeNull();
    expect(normaliseSelection(42)).toBeNull();
    expect(normaliseSelection("x".repeat(MAX_SELECTION_CHARS + 5))?.length).toBe(MAX_SELECTION_CHARS);
  });

  it("logs origin only, never the full URL", () => {
    expect(originOnly("https://bank.example/acct?id=123")).toBe("https://bank.example");
    expect(originOnly("chrome://settings")).toBe("a page");
    expect(originOnly("not a url")).toBe("a page");
  });

  it("parses pending payloads", () => {
    expect(parsePending({ text: " hi ", url: "https://a.example/x", at: 5 })).toEqual({ text: "hi", origin: "https://a.example", at: 5 });
    expect(parsePending({ text: "" })).toBeNull();
    expect(parsePending(null)).toBeNull();
  });

  it("is a no-op outside an extension", () => {
    const cb = vi.fn();
    watchSelections(cb);
    expect(cb).not.toHaveBeenCalled();
  });

  it("delivers then clears a stored selection", async () => {
    const store: Record<string, unknown> = { [SELECTION_KEY]: { text: "draft", url: "https://x.example/p" } };
    const removed: string[] = [];
    (globalThis as Record<string, unknown>).chrome = {
      storage: {
        session: {
          get: async (k: string) => ({ [k]: store[k] }),
          remove: async (k: string) => { removed.push(k); delete store[k]; },
        },
        onChanged: { addListener: () => {} },
      },
    };
    const cb = vi.fn();
    watchSelections(cb);
    await new Promise((r) => setTimeout(r, 0));
    expect(cb).toHaveBeenCalledWith(expect.objectContaining({ text: "draft", origin: "https://x.example" }));
    expect(removed).toEqual([SELECTION_KEY]);
    delete (globalThis as Record<string, unknown>).chrome;
  });
});

describe("manifest", () => {
  const m = JSON.parse(readFileSync("extension/public/manifest.json", "utf8"));
  it("is MV3 with a side panel and minimal permissions", () => {
    expect(m.manifest_version).toBe(3);
    expect(m.side_panel.default_path).toBe("index.html");
    expect([...m.permissions].sort()).toEqual(["contextMenus", "sidePanel", "storage"]);
    expect(m.host_permissions).toBeUndefined();
    expect(m.content_scripts).toBeUndefined();
  });
});
