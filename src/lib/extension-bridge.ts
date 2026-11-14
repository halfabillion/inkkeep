/**
 * Chrome side-panel bridge. When InkKeep runs as an extension side panel,
 * the background worker stores a page selection in chrome.storage.session
 * (memory only, never synced, never sent anywhere). The panel picks it up here.
 * In a normal web page `chrome.storage` is absent and every function is a no-op.
 */
export const SELECTION_KEY = "inkkeep:selection";
export const MAX_SELECTION_CHARS = 20000;

export interface PendingSelection {
  text: string;
  /** Page origin only (no path or query), for the activity log. */
  origin: string;
  at: number;
}

/** Trim, normalise line endings and cap length. Returns null for empty input. */
export function normaliseSelection(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.replace(/\r\n?/g, "\n").trim();
  if (!text) return null;
  return text.length > MAX_SELECTION_CHARS ? text.slice(0, MAX_SELECTION_CHARS) : text;
}

/** Keep only scheme+host so the log never records full URLs. */
export function originOnly(url: unknown): string {
  if (typeof url !== "string") return "a page";
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : "a page";
  } catch {
    return "a page";
  }
}

export function parsePending(value: unknown): PendingSelection | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const text = normaliseSelection(v.text);
  if (!text) return null;
  return { text, origin: originOnly(v.url), at: typeof v.at === "number" ? v.at : Date.now() };
}

interface SessionArea {
  get(key: string): Promise<Record<string, unknown>>;
  remove(key: string): Promise<void>;
}
interface ChromeLike {
  storage?: {
    session?: SessionArea;
    onChanged?: { addListener(cb: (changes: Record<string, { newValue?: unknown }>, area: string) => void): void };
  };
}

function chromeApi(): ChromeLike | null {
  const c = (globalThis as { chrome?: ChromeLike }).chrome;
  return c?.storage?.session ? c : null;
}

export function isExtensionPanel(): boolean {
  return chromeApi() !== null;
}

/** Deliver the pending selection (now and on every later one), then clear it. */
export function watchSelections(onSelection: (s: PendingSelection) => void): void {
  const c = chromeApi();
  if (!c?.storage?.session) return;
  const session = c.storage.session;
  const take = async () => {
    const got = await session.get(SELECTION_KEY);
    const pending = parsePending(got[SELECTION_KEY]);
    if (pending) {
      await session.remove(SELECTION_KEY);
      onSelection(pending);
    }
  };
  void take();
  c.storage.onChanged?.addListener((changes, area) => {
    if (area === "session" && changes[SELECTION_KEY]?.newValue) void take();
  });
}
