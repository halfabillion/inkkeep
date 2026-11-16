import "./styles/app.css";
import { createEngine } from "./lib/engine";
import { inspectSensitivity } from "./lib/sensitivity";
import { ACTION_META } from "./lib/prompts";
import { DEFAULT_SAMPLE, SAMPLES } from "./lib/samples";
import { watchSelections } from "./lib/extension-bridge";
import type { ActionId, GenerateHold, GenerateSuccess, Lamp, UserMode } from "./types";

const engine = createEngine();

const MODES: UserMode[] = ["prefer_on_device", "only_on_device", "ask_before_cloud"];
const MODE_LABEL: Record<UserMode, string> = {
  prefer_on_device: "On-device first",
  only_on_device: "Locked",
  ask_before_cloud: "Ask before cloud",
};

interface LogEntry {
  at: string;
  line: string;
}

const state = {
  mode: "prefer_on_device" as UserMode,
  text: DEFAULT_SAMPLE.text,
  sampleId: DEFAULT_SAMPLE.id,
  pretendNano: true,
  pendingAction: null as ActionId | null,
  result: null as GenerateSuccess | GenerateHold | null,
  busy: false,
  log: [] as LogEntry[],
};

const MODE_COPY: Record<UserMode, string> = {
  prefer_on_device:
    "On-device first. If Gemini Nano is not available in this Chrome, the run falls back to the cloud through Firebase AI Logic.",
  only_on_device:
    "Locked. The text never leaves this machine. If Nano is missing, InkKeep refuses rather than calling the cloud.",
  ask_before_cloud:
    "Ask before cloud. On-device when possible; otherwise InkKeep shows the text and waits for your yes.",
};

function lampFrom(result: GenerateSuccess | GenerateHold | null, busy: boolean): { lamp: Lamp | "IDLE" | "RUNNING"; label: string } {
  if (busy) return { lamp: "RUNNING", label: "Working" };
  if (!result) return { lamp: "IDLE", label: "Idle" };
  if (result.ok) return { lamp: result.source, label: result.source === "ON_DEVICE" ? "On device" : "Cloud" };
  return { lamp: result.lamp, label: result.lamp === "LOCKED" ? "Locked" : result.lamp === "WAITING" ? "Waiting for you" : "Error" };
}

function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderRisk(text: string): string | null {
  try {
    const data = JSON.parse(text) as {
      summary?: string;
      flags?: { severity?: string; kind?: string; excerpt?: string; note?: string }[];
    };
    if (!data || !Array.isArray(data.flags)) return null;
    const flags = data.flags
      .map((f) => {
        const sev = (f.severity ?? "low").toLowerCase();
        return `<article class="flag ${escapeHtml(sev)}">
          <div class="sev">${escapeHtml(sev)} · ${escapeHtml(f.kind ?? "flag")}</div>
          ${f.excerpt ? `<blockquote>${escapeHtml(f.excerpt)}</blockquote>` : ""}
          <p>${escapeHtml(f.note ?? "")}</p>
        </article>`;
      })
      .join("");
    return `<p>${escapeHtml(data.summary ?? "")}</p><div class="flags">${flags || "<p>No flags.</p>"}</div>`;
  } catch {
    return null;
  }
}

function bannerHtml(text: string): string {
  if (text.trim() === "") {
    return `<div class="banner empty-draft" role="status"><strong>The draft is empty.</strong> Paste or type something, or load a sample, then pick an action.</div>`;
  }
  const sensitivity = inspectSensitivity(text);
  if (!sensitivity.sensitive) return "";
  const lockBtn =
    state.mode === "only_on_device"
      ? `<p class="locked-ok">Locked is on, so this text cannot leave the machine.</p>`
      : `<button type="button" class="text-btn" data-lock>Switch to Locked</button>`;
  return `<div class="banner" role="status">
      <strong>This draft looks sensitive. Consider Locked.</strong>
      This check runs only on your machine and is not sent to a model.
      <ul>${sensitivity.hits.map((h) => `<li>${escapeHtml(h.label)}${h.excerpt ? `: “${escapeHtml(h.excerpt)}”` : ""}</li>`).join("")}</ul>
      ${lockBtn}
    </div>`;
}

function setMode(mode: UserMode): void {
  state.mode = mode;
  state.result = null;
  state.pendingAction = null;
  log(`Mode set to ${MODE_LABEL[mode]}.`);
  render();
  document.querySelector<HTMLButtonElement>(`[data-mode="${mode}"]`)?.focus();
}

function bindBanner(): void {
  document.querySelector<HTMLButtonElement>("[data-lock]")?.addEventListener("click", () => setMode("only_on_device"));
}

function render(): void {
  const app = document.querySelector("#app");
  if (!app) return;
  const lamp = lampFrom(state.result, state.busy);
  const lampClass =
    lamp.lamp === "ON_DEVICE"
      ? "on_device"
      : lamp.lamp === "IN_CLOUD"
        ? "in_cloud"
        : lamp.lamp === "LOCKED"
          ? "locked"
          : lamp.lamp === "WAITING"
            ? "waiting"
            : lamp.lamp === "ERROR"
              ? "error"
              : "idle";

  const actions = (Object.keys(ACTION_META) as ActionId[])
    .map((id) => {
      const meta = ACTION_META[id];
      return `<button type="button" data-action="${id}" ${state.busy || state.text.trim() === "" ? "disabled" : ""} title="${escapeHtml(meta.hint)}">${escapeHtml(meta.label)}</button>`;
    })
    .join("");

  let output = `<p class="output empty">Run an action. The lamp will say whether the words were produced on this device or in the cloud.</p>`;
  let consent = "";
  let meta = "";
  if (state.result?.ok) {
    const risk = state.result.text.trim().startsWith("{") ? renderRisk(state.result.text) : null;
    output = risk
      ? `<div class="output">${risk}</div>`
      : `<div class="output">${escapeHtml(state.result.text)}</div>`;
    meta = `<div class="meta">${state.result.standIn ? "stand-in · " : ""}${state.result.source} · ${state.result.durationMs} ms · ${escapeHtml(state.result.decision.reason)}</div>`;
  } else if (state.result && !state.result.ok) {
    if (state.result.kind === "ask") {
      consent = `<div class="consent" role="alertdialog" aria-labelledby="consent-title">
        <strong id="consent-title">Send this draft to the cloud?</strong>
        <p>${escapeHtml(state.result.message)}</p>
        <p>The on-device model is not available. If you agree, this exact text (${state.text.length} characters) will be sent through Firebase AI Logic to the cloud model. It will not be sent anywhere else.</p>
        <pre class="consent-preview" aria-label="Text that would be sent">${escapeHtml(state.text.length > 600 ? state.text.slice(0, 600) + "\n…" : state.text)}</pre>
        ${inspectSensitivity(state.text).sensitive ? `<p class="consent-warn"><strong>Warning:</strong> the local check found sensitive markers in this text.</p>` : ""}
        <div class="btns">
          <button type="button" class="yes" data-consent="yes">Send to cloud</button>
          <button type="button" class="no" data-consent="no">Cancel</button>
        </div>
      </div>`;
    } else {
      const unlock =
        state.result.kind === "blocked"
          ? `<p class="hint">Nothing was sent. To continue, install Gemini Nano in Chrome, or switch to <button type="button" class="text-btn" data-mode-inline="ask_before_cloud">Ask before cloud</button>.</p>`
          : "";
      output = `<div class="output ${state.result.kind === "blocked" ? "refused" : ""}">${escapeHtml(state.result.message)}</div>${unlock}`;
    }
  }

  app.innerHTML = `
    <header class="top">
      <div class="brand">
        <h1>InkKeep</h1>
        <p>Write and review sensitive text on your device first. Cloud only when you say so.</p>
      </div>
      <div class="engine-pill">${escapeHtml(engine.label)}</div>
    </header>

    <div class="modes" role="radiogroup" aria-label="Routing mode">
      ${MODES.map((m) => `<button type="button" role="radio" data-mode="${m}" aria-checked="${state.mode === m}" aria-pressed="${state.mode === m}" tabindex="${state.mode === m ? 0 : -1}">${MODE_LABEL[m]}</button>`).join("")}
    </div>
    <p class="mode-note">${escapeHtml(MODE_COPY[state.mode])}</p>

    <div class="grid">
      <section class="panel" aria-labelledby="draft-title">
        <h2 id="draft-title">Draft</h2>
        <div id="banner-slot">${bannerHtml(state.text)}</div>
        <textarea id="draft" aria-labelledby="draft-title" spellcheck="true" placeholder="Paste a draft you would rather keep on this machine.">${escapeHtml(state.text)}</textarea>
        <div class="actions">${actions}</div>
        <p class="kbd-hint">Shortcut: Ctrl+Enter (or ⌘+Enter) runs Rewrite. Arrow keys move between modes.</p>
        <div class="row">
          <label>Sample <select id="sample" aria-label="Load a sample draft">${SAMPLES.map((x) => `<option value="${x.id}" ${x.id === state.sampleId ? "selected" : ""}>${escapeHtml(x.label)}</option>`).join("")}</select></label>
          <button type="button" class="sample" data-sample>Load</button>
          <label><input type="checkbox" id="nano" ${state.pretendNano ? "checked" : ""} /> Pretend Nano is available (demo)</label>
        </div>
      </section>
      <section class="panel" aria-labelledby="out-title" aria-live="polite">
        <h2 id="out-title">Result</h2>
        <div class="lamp ${lampClass}"><span class="dot"></span> ${escapeHtml(lamp.label)}</div>
        ${consent}
        ${output}
        ${meta}
      </section>
    </div>

    <section class="log" aria-labelledby="log-title">
      <h2 id="log-title">Routing log</h2>
      ${
        state.log.length === 0
          ? `<p class="empty">Runs will appear here, with the reason and the source.</p>`
          : `<ol>${state.log
              .map((e) => `<li><time>${escapeHtml(e.at)}</time> — ${escapeHtml(e.line)}</li>`)
              .join("")}</ol>`
      }
    </section>

    <footer class="fine">
      InkKeep is being built for the #BuildHybridAI 2026 hackathon. All generative inference goes through Firebase AI Logic when a project is configured. In demo mode the words are a local stand-in; the routing policy is the same.
    </footer>
  `;

  const draft = document.querySelector<HTMLTextAreaElement>("#draft");
  draft?.addEventListener("input", () => {
    state.text = draft.value;
    // Re-render only the banner would be nicer; for v0, debounce a light refresh.
    refreshBannerOnly();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode as UserMode));
    btn.addEventListener("keydown", (ev) => {
      const i = MODES.indexOf(state.mode);
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
        ev.preventDefault();
        setMode(MODES[(i + 1) % MODES.length]);
      } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
        ev.preventDefault();
        setMode(MODES[(i + MODES.length - 1) % MODES.length]);
      }
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-mode-inline]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.modeInline as UserMode));
  });
  bindBanner();
  draft?.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter" && state.text.trim() !== "" && !state.busy) {
      ev.preventDefault();
      void run("rewrite" as ActionId, false);
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      void run(btn.dataset.action as ActionId, false);
    });
  });

  document.querySelector<HTMLButtonElement>("[data-sample]")?.addEventListener("click", () => {
    const pick = document.querySelector<HTMLSelectElement>("#sample")?.value ?? DEFAULT_SAMPLE.id;
    const sample = SAMPLES.find((x) => x.id === pick) ?? DEFAULT_SAMPLE;
    state.sampleId = sample.id;
    state.text = sample.text;
    log(`Loaded sample: ${sample.label}.`);
    state.result = null;
    render();
  });

  document.querySelector<HTMLInputElement>("#nano")?.addEventListener("change", (ev) => {
    state.pretendNano = (ev.target as HTMLInputElement).checked;
  });

  document.querySelectorAll<HTMLButtonElement>("[data-consent]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.consent === "yes" && state.pendingAction) {
        void run(state.pendingAction, true);
      } else {
        state.result = null;
        state.pendingAction = null;
        log("You cancelled the cloud send.");
        render();
      }
    });
  });
}

function refreshBannerOnly(): void {
  // Keep typing snappy: don't rebuild the textarea (that would reset the cursor).
  // Update only the sensitivity banner and the action buttons' enabled state.
  const slot = document.querySelector("#banner-slot");
  if (slot) slot.innerHTML = bannerHtml(state.text);
  bindBanner();
  const empty = state.text.trim() === "";
  document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((b) => {
    b.disabled = empty || state.busy;
  });
}

function log(line: string): void {
  const at = new Date().toLocaleTimeString("en-GB", { hour12: false, timeZone: "Europe/London" });
  state.log.unshift({ at, line });
  state.log = state.log.slice(0, 20);
}

async function run(action: ActionId, cloudConsent: boolean): Promise<void> {
  state.busy = true;
  state.pendingAction = action;
  render();
  // Re-set text after render (textarea was rebuilt).
  const draft = document.querySelector<HTMLTextAreaElement>("#draft");
  if (draft) state.text = draft.value;

  const result = await engine.generate({
    action,
    text: state.text,
    mode: state.mode,
    onDeviceAvailable: state.pretendNano,
    cloudConsent,
  });
  state.busy = false;
  state.result = result;
  if (result.ok) {
    log(
      `${ACTION_META[action].label}: ${result.source}${result.standIn ? " (stand-in)" : ""} — ${result.decision.reason}`,
    );
    state.pendingAction = null;
  } else if (result.kind === "ask") {
    log(`${ACTION_META[action].label}: waiting for cloud consent — ${result.decision.reason}`);
    queueMicrotask(() => document.querySelector<HTMLButtonElement>(".consent .no")?.focus());
  } else if (result.kind === "blocked") {
    log(`${ACTION_META[action].label}: blocked — ${result.decision.reason}`);
    state.pendingAction = null;
  } else {
    log(`${ACTION_META[action].label}: error — ${result.message}`);
    state.pendingAction = null;
  }
  render();
}

render();

// Side-panel mode: a page selection sent from the right-click menu replaces the draft.
watchSelections((sel) => {
  state.text = sel.text;
  state.result = null;
  state.pendingAction = null;
  log(`Loaded ${sel.text.length} characters selected on ${sel.origin}. Nothing was sent anywhere.`);
  render();
  document.querySelector<HTMLTextAreaElement>("#draft")?.focus();
});
