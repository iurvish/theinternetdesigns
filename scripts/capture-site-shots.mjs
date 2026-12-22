/**
 * Screenshots every curated site into `public/site-shots/`, so the Websites
 * grid paints still images and only runs a site the reader hovers.
 *
 *   node scripts/capture-site-shots.mjs          # only missing shots
 *   node scripts/capture-site-shots.mjs --all    # retake everything
 *
 * Drives a locally installed Chrome over DevTools with a throwaway profile.
 * It waits in real time because many of these sites open on an intro animation.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = "public/site-shots";
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 9000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Headless Chrome only ever sees these sites' intro screens, so their image is
// the site's own `og:image`, saved by hand. Never overwrite it.
const HAND_SAVED = new Set([
  "loopsii.com",
  "continuance.ai",
  "preymaker.com",
  "overworldaudio.com",
  "emotion-agency.com",
  "extrafazant.nl",
]);

const source = await readFile("features/posts/curated-sites.ts", "utf8");
const all = process.argv.includes("--all");
const queue = [...source.matchAll(/\["[^"]+", "(https:\/\/[^"]+)", "/g)]
  .map((m) => m[1])
  .map((url) => ({
    url,
    file: path.join(OUT, `${new URL(url).hostname.replace(/^www\./, "")}.jpg`),
  }))
  .filter(({ file }) =>
    existsSync(file) ? all && !HAND_SAVED.has(path.basename(file, ".jpg")) : true,
  );

await mkdir(OUT, { recursive: true });
const profile = await mkdtemp(path.join(tmpdir(), "site-shots-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "--hide-scrollbars",
  "--mute-audio",
  "--no-first-run",
  // The real GPU: many intros are WebGL and stay blank on the software renderer.
  "--use-angle=metal",
  "--enable-gpu",
]);
const endpoint = await new Promise((resolve, reject) => {
  chrome.on("error", reject);
  chrome.stderr.on("data", (d) => {
    const m = String(d).match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolve(m[1]);
  });
});

const ws = new WebSocket(endpoint);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let nextId = 0;
const pending = new Map();
ws.addEventListener("message", ({ data }) => {
  const msg = JSON.parse(data);
  pending.get(msg.id)?.(msg);
  pending.delete(msg.id);
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 30_000);
    pending.set(id, (msg) => {
      clearTimeout(timer);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

async function shoot({ url, file }) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  try {
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send(
      "Emulation.setDeviceMetricsOverride",
      { width: 1440, height: 900, deviceScaleFactor: 0.6, mobile: false },
      sessionId,
    );
    await send("Page.navigate", { url }, sessionId);
    await sleep(SETTLE_MS);
    // Some sites hold their first screen until the reader does something.
    // Scrolling down and back wakes them without following any link.
    // A page too busy to take the input still gets its screenshot.
    try {
      // WAKE=0 skips it, for pages whose smooth scroll never gets back to top.
      if (process.env.WAKE === "0") throw new Error("skipped");
      for (const deltaY of [600, 600, -600, -600, -600]) {
        await send(
          "Input.dispatchMouseEvent",
          { type: "mouseWheel", x: 720, y: 450, deltaX: 0, deltaY },
          sessionId,
        );
        await sleep(400);
      }
    } catch {}
    await sleep(3000);
    const { data } = await send(
      "Page.captureScreenshot",
      { format: "jpeg", quality: 78 },
      sessionId,
    );
    await writeFile(file, Buffer.from(data, "base64"));
    console.log("ok  ", url);
  } catch (error) {
    console.log("fail", url, error.message);
  } finally {
    await send("Target.closeTarget", { targetId }).catch(() => {});
  }
}

// A few at a time: more and the heavy WebGL intros starve each other.
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) await shoot(queue.shift());
  }),
);

ws.close();
chrome.kill();
await sleep(500);
await rm(profile, { recursive: true, force: true });
