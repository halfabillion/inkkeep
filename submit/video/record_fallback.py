"""Record the InkKeep fallback demo (demo mode, no Firebase config) as JPEG
screencast frames from headless Chromium, then assemble with ffmpeg.
Serve the app first:  npx vite preview --port 4317 --strictPort
"""
import base64, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
FR = "/tmp/inkkeep_frames"
URL = "http://localhost:4317/"
os.makedirs(FR, exist_ok=True)
for f in os.listdir(FR):
    os.remove(os.path.join(FR, f))

side_img = base64.b64encode(open(os.path.join(ROOT, "submit/evidence/inkkeep-context-handoff.webp"), "rb").read()).decode()

OVERLAY_JS = r"""
window.__cap = (text) => {
  let bar = document.getElementById('__capbar');
  if (!bar) {
    bar = document.createElement('div'); bar.id='__capbar';
    bar.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:100000;background:rgba(20,18,16,.88);color:#fff;font:500 19px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:14px 28px 16px;display:flex;gap:16px;align-items:center';
    bar.innerHTML='<span style="flex:none;background:#9a5410;color:#fff;font-size:12px;font-weight:700;letter-spacing:.08em;padding:4px 8px;border-radius:4px">DEMO MODE · ON-DEVICE STAND-IN</span><span id="__captext"></span>';
    document.body.appendChild(bar);
    document.body.style.paddingBottom='110px';
  }
  bar.style.display = text ? 'flex' : 'none';
  document.getElementById('__captext').textContent = text || '';
};
window.__card = (html) => {
  let c = document.getElementById('__card');
  if (!html) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('div'); c.id='__card'; document.body.appendChild(c); }
  c.style.cssText='position:fixed;inset:0;z-index:99999;background:#f4efe6;color:#1b1814;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:400 22px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:40px';
  c.innerHTML = html;
};
window.__hl = (sel) => {
  document.querySelectorAll('.__hl').forEach(e=>{e.classList.remove('__hl');e.style.outline='';});
  if (!sel) return;
  const e = document.querySelector(sel); if (!e) return;
  e.classList.add('__hl'); e.style.outline='3px solid #c2410c'; e.style.outlineOffset='4px';
};
"""

frames = []

def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1440, "height": 810}, device_scale_factor=4/3)
        pg = ctx.new_page()
        pg.add_init_script(OVERLAY_JS)
        pg.goto(URL)
        pg.wait_for_selector("#draft")
        cdp = ctx.new_cdp_session(pg)

        def on_frame(ev):
            idx = len(frames)
            path = f"{FR}/f{idx:05d}.jpg"
            with open(path, "wb") as fh:
                fh.write(base64.b64decode(ev["data"]))
            frames.append((time.monotonic(), path))
            try:
                cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
            except Exception:
                pass
        cdp.on("Page.screencastFrame", on_frame)

        cap = lambda t: pg.evaluate("t => window.__cap(t)", t)
        card = lambda h: pg.evaluate("h => window.__card(h)", h)
        hl = lambda s: pg.evaluate("s => window.__hl(s)", s)
        w = lambda s: pg.wait_for_timeout(int(s * 1000))
        top = lambda: pg.evaluate("window.scrollTo({top:0,behavior:'smooth'})")
        def near(sel):
            pg.evaluate("s => { const e=document.querySelector(s); window.scrollTo({top: Math.max(0, e.getBoundingClientRect().top + window.scrollY - 110), behavior:'smooth'}); }", sel)
            pg.wait_for_timeout(700)
        def scroll_to(sel):
            pg.evaluate("s => document.querySelector(s).scrollIntoView({behavior:'smooth',block:'center'})", sel)

        # Title card shown before screencast starts so first frame is the card.
        card("""<div style="font:700 64px/1.1 Georgia,serif">InkKeep</div>
          <div style="margin-top:14px;font-size:26px">Write and review sensitive text on your device first. Cloud only when you say so.</div>
          <div style="margin-top:36px;max-width:980px;font-size:20px;color:#5a5249;background:#fff8ec;border:1px solid #d9cbb5;border-radius:8px;padding:18px 24px">
          Demo-mode recording. The Firebase project is not configured yet, so the words come from a deterministic local stand-in and the lamp is a labelled stand-in, not real Gemini Nano or cloud inference. The routing policy and the sensitivity check shown here are the real app code.</div>""")
        w(0.5)
        cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "maxWidth": 1920, "maxHeight": 1080, "everyNthFrame": 1})
        w(9)
        card(None)
        cap("Some drafts should never leave your laptop. InkKeep makes the on-device vs cloud choice visible, and yours.")
        w(1.5)
        # Empty draft state
        pg.fill("#draft", "")
        w(4.5)
        cap("Empty draft: actions are disabled until there is text. Nothing runs, nothing is sent.")
        hl(".actions"); w(5.5); hl(None)

        # Modes
        cap("Three routing modes: On-device first · Locked · Ask before cloud.")
        hl(".modes"); w(4.5)
        pg.focus('[data-mode="prefer_on_device"]')
        cap("Keyboard path: arrow keys move between modes. Each mode explains exactly what it will do.")
        w(1.5)
        pg.keyboard.press("ArrowRight"); w(3.5)
        pg.keyboard.press("ArrowRight"); w(3.5)
        pg.keyboard.press("ArrowRight"); w(2.5)
        hl(None)
        cap("With Firebase configured, every request goes through Firebase AI Logic hybrid inference (Gemini Nano on Chrome desktop, cloud Gemini only when allowed).")
        w(5.5)

        # Ordinary sample -> Rewrite (Ctrl+Enter)
        cap("Load the ordinary sample: a client reply.")
        pg.select_option("#sample", "meeting"); w(1.2)
        hl("[data-sample]"); w(1); pg.click("[data-sample]"); hl(None); w(2.5)
        cap("Ctrl+Enter runs Rewrite. 'Pretend Nano is available' is ticked, so the policy routes on device.")
        pg.click("#draft"); pg.keyboard.press("End"); w(2)
        pg.keyboard.press("Control+Enter"); w(1.5)
        top(); w(0.6); hl(".lamp")
        cap("Lamp: ON DEVICE. In demo mode this is a labelled stand-in; with Firebase it shows the SDK's own inferenceSource, not a guess.")
        w(6)
        hl(".meta"); cap("The result line says 'stand-in', the source, and why the policy chose this route."); w(5); hl(None)
        scroll_to(".log"); w(1.2)
        hl(".log"); cap("Every run is written to the routing log with its reason and source. The log stays in the page."); w(5.5); hl(None)
        top(); w(1.2)

        # Sensitive sample
        cap("Now a sensitive draft: a bank complaint with a card number, sort code and NI number (all fictional).")
        pg.select_option("#sample", "bank"); w(1); pg.click("[data-sample]"); w(2.5)
        hl(".banner")
        cap("A local, non-model check flags it and recommends Locked. The check that spotted this never touched a model.")
        w(6.5)
        hl("[data-lock]"); w(1.2); pg.click("[data-lock]"); hl(None); w(1.5)
        cap("Switched to Locked: this text cannot leave the machine.")
        w(3)
        pg.click('[data-action="risk"]')
        w(1.0); near("#out-title"); w(0.5)
        hl(".output")
        cap("Risk review returns structured JSON, rendered as flags, produced on device (local stand-in in this recording).")
        w(6.5); hl(None)

        # Locked + Nano missing -> refusal
        cap("What if Gemini Nano is missing? Untick 'Pretend Nano is available' to simulate a Chrome without the model.")
        hl("#nano"); w(1.5); pg.click("#nano"); w(2.5); hl(None)
        pg.click('[data-action="rewrite"]'); w(1.0); near("#out-title"); w(0.5)
        hl(".output")
        cap("Locked refuses, with guidance. It never quietly falls back to the cloud. No network call is made.")
        w(7); hl(None)

        # Ask before cloud -> consent -> yes -> CLOUD
        cap("Ask before cloud, using the ordinary sample.")
        pg.click('[data-mode="ask_before_cloud"]'); w(1)
        pg.select_option("#sample", "meeting"); pg.click("[data-sample]"); w(2)
        pg.click('[data-action="rewrite"]'); w(1.0); near("#out-title"); w(0.5)
        hl(".consent")
        cap("Nano is unavailable, so InkKeep shows the exact text that would be sent and waits for your yes.")
        w(6.5)
        hl(".consent .yes"); w(1.2); pg.click(".consent .yes"); w(1.0); near("#out-title"); w(0.5); hl(".lamp")
        cap("Only after an explicit yes: lamp shows CLOUD. Here it is the demo stand-in; the live Firebase cloud call switches on once the project config is added.")
        w(7); hl(None)

        # Side panel (real Chrome load test screenshot)
        card(f"""<img src="data:image/webp;base64,{side_img}" style="max-width:92%;max-height:78vh;border:1px solid #cbbfa9;border-radius:6px;box-shadow:0 6px 30px rgba(0,0,0,.15)">
          <div style="margin-top:14px;font-size:17px;color:#5a5249">Still from a real Chrome 156 load of the unpacked extension (demo mode), 15 Nov 2026.</div>""")
        cap("Same app as a Chrome side panel: select text, right-click 'Review in InkKeep (stays on device)'.")
        w(7)
        cap("Three permissions, no host access. The selection lives in session memory and is cleared after one read.")
        w(7)

        # End card
        cap(None)
        card("""<div style="font:700 60px/1.1 Georgia,serif">InkKeep</div>
          <div style="margin-top:14px;font-size:26px">Private by default, capable when you allow it.</div>
          <div style="margin-top:28px;font-size:20px;color:#5a5249">Built with Firebase AI Logic hybrid inference · #BuildHybridAI 2026</div>
          <div style="margin-top:20px;font-size:17px;color:#7a6f63">This recording uses demo mode (local stand-in). Real on-device / cloud runs need the Firebase project config.</div>""")
        w(8)
        cdp.send("Page.stopScreencast")
        w(0.3)
        frames.append((time.monotonic(), frames[-1][1]))
        b.close()

    # concat list with real durations
    lst = os.path.join(FR, "list.txt")
    with open(lst, "w") as fh:
        for (t, pth), (t2, _) in zip(frames, frames[1:]):
            fh.write(f"file '{pth}'\nduration {max(t2 - t, 0.001):.4f}\n")
        fh.write(f"file '{frames[-1][1]}'\n")
    out = os.path.join(HERE, "inkkeep-demo-fallback.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xf4efe6,fps=30,format=yuv420p",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", "-an", out], check=True)
    print("frames", len(frames), "->", out)

if __name__ == "__main__":
    main()
