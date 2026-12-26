/**
 * Imports finished app libraries (see ~/app-screen-library) for the App
 * Screens surface: web-sized images into `public/app-shots/<slug>/` and one
 * data file per app into `features/apps/data/<slug>.json`.
 *
 *   node scripts/import-app-library.mjs                 # every library
 *   node scripts/import-app-library.mjs linear          # just one
 *   APP_LIBRARY=/path/to/library node scripts/...       # another source folder
 *
 * A new app also needs an entry in `features/apps/catalog.ts` and an icon at
 * `public/app-shots/icons/<slug>.webp`.
 *
 * Flow steps in a library are copies of its screens, so they're matched by
 * content and stored as references. A step that matches nothing stops the
 * import instead of quietly losing a screen.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";

const run = promisify(execFile);
const SOURCE =
  process.env.APP_LIBRARY ?? path.join(homedir(), "app-screen-library/library");
const OUT = "public/app-shots";
const DATA = "features/apps/data";

/** Grid tiles top out near 270 CSS px, so 540 covers a 2x display. */
const THUMB_WIDTH = 540;
const PARALLEL = 6;
/** Path segments the app routes already use. */
const RESERVED = new Set(["screens", "flows", "elements"]);

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const stripOrder = (s) => s.replace(/^\d+\s+/, "");
/** The text comes from Android's XML dump, entities and all. */
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
const md5 = (buf) => createHash("md5").update(buf).digest("hex");

async function eachLimit(items, fn) {
  const queue = [...items.entries()];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let next; (next = queue.shift()); ) await fn(next[1], next[0]);
    }),
  );
}

/** What each section does, from overview.md. */
function parseSections(markdown) {
  const what = new Map();
  for (const block of markdown.split(/^## /m).slice(1)) {
    const [title] = block.split("\n", 1);
    const text = block.match(/\*\*What it does:\*\*\s*(.+)/)?.[1].trim();
    // The library writes "What it does: moves between sections" — a sentence
    // on its own here, so it gets its capital.
    what.set(title.trim(), text ? text[0].toUpperCase() + text.slice(1) : null);
  }
  return what;
}

async function importLibrary(dir) {
  const [, name, platform, version] = dir.match(/^(.+)-(\w+)-v([\d.]+)$/);
  const slug = slugify(name);
  if (RESERVED.has(slug)) throw new Error(`"${slug}" is a reserved route`);
  const root = path.join(SOURCE, dir);
  const html = await readFile(path.join(root, "index.html"), "utf8");
  const raw = JSON.parse(
    html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1],
  );
  const csv = await readFile(path.join(root, "index.csv"), "utf8");
  const what = parseSections(
    await readFile(path.join(root, "overview.md"), "utf8"),
  );

  const out = path.join(OUT, slug);
  await rm(out, { recursive: true, force: true });
  for (const d of ["full", "thumb", "elements", "motion"]) {
    await mkdir(path.join(out, d), { recursive: true });
  }

  const idByHash = new Map();
  const screens = new Array(raw.screens.length);
  await eachLimit(raw.screens, async (s, i) => {
    const buf = await readFile(path.join(root, s.file));
    const id = path.basename(s.file, ".png").replace(/^\d+-/, "");
    idByHash.set(md5(buf), id);
    await sharp(buf)
      .webp({ quality: 88 })
      .toFile(path.join(out, "full", `${id}.webp`));
    await sharp(buf)
      .resize(THUMB_WIDTH)
      .webp({ quality: 82 })
      .toFile(path.join(out, "thumb", `${id}.webp`));
    screens[i] = {
      id,
      name: s.name,
      section: slugify(stripOrder(s.flow)),
      pattern: s.pattern,
      state: s.state,
      theme: s.theme,
      elements: s.elements,
      text: decode(s.text)
        .split(" / ")
        .filter((t) => t && t !== "[hidden]" && t !== "/")
        .join(" · "),
    };
  });
  if (new Set(screens.map((s) => s.id)).size !== screens.length) {
    throw new Error(`${dir}: two screens share an id`);
  }

  const highlights = (await readdir(path.join(root, "00-Highlights")))
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((f) => f.replace(/^\d+-|\.png$/g, ""));

  const flows = [];
  for (const f of raw.flows) {
    const steps = [];
    for (const step of f.steps) {
      const id = idByHash.get(md5(await readFile(path.join(root, step.file))));
      if (!id) throw new Error(`${dir}: ${step.file} matches no screen`);
      steps.push(id);
    }
    flows.push({ slug: slugify(f.name), name: f.name, steps });
  }

  const elements = new Array(raw.elements.length);
  await eachLimit(raw.elements, async (e, i) => {
    const id = `${slugify(e.type)}-${path.basename(e.file, ".png")}`;
    const info = await sharp(path.join(root, e.file))
      .webp({ quality: 90 })
      .toFile(path.join(out, "elements", `${id}.webp`));
    elements[i] = {
      id,
      name: e.name,
      type: e.type,
      source: e.source,
      width: info.width,
      height: info.height,
    };
  });

  const motion = [];
  const motionDir = path.join(root, "02-Flows/motion");
  if (existsSync(motionDir)) {
    for (const f of (await readdir(motionDir)).sort()) {
      if (!f.endsWith(".mp4")) continue;
      const id = f.replace(/^m-\d+-|\.mp4$/g, "");
      const dest = path.join(out, "motion", `${id}.mp4`);
      // prettier-ignore
      await run("ffmpeg", ["-y", "-v", "error", "-i", path.join(motionDir, f),
        "-vf", `scale=${THUMB_WIDTH}:-2`, "-an", "-c:v", "libx264", "-crf", "27",
        "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", dest]);
      const poster = path.join(out, "motion", `${id}.webp`);
      const { stdout } = await run(
        "ffmpeg",
        // prettier-ignore
        ["-v", "error", "-i", dest, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"],
        { encoding: "buffer", maxBuffer: 32 * 1024 * 1024 },
      );
      await sharp(stdout).webp({ quality: 80 }).toFile(poster);
      motion.push(id);
    }
  }

  const sections = [...new Set(raw.screens.map((s) => s.flow))].map((title) => ({
    slug: slugify(stripOrder(title)),
    name: stripOrder(title),
    what: what.get(title) ?? null,
  }));
  const dates = csv.match(/\d{4}-\d{2}-\d{2}/g) ?? [];

  const data = {
    slug,
    platform,
    version,
    captured: dates.sort().at(-1) ?? null,
    sections,
    screens,
    highlights: highlights.filter((id) => screens.some((s) => s.id === id)),
    flows,
    elements,
    motion,
  };
  await writeFile(
    path.join(DATA, `${slug}.json`),
    `${JSON.stringify(data, null, 1)}\n`,
  );
  console.log(
    `${slug}: ${screens.length} screens, ${flows.length} flows, ${elements.length} elements, ${motion.length} clips, ${data.highlights.length} highlights`,
  );
}

await mkdir(DATA, { recursive: true });
const only = process.argv.slice(2);
const dirs = (await readdir(SOURCE)).filter(
  (d) =>
    /^.+-\w+-v[\d.]+$/.test(d) &&
    !d.endsWith(".zip") &&
    (only.length === 0 || only.includes(slugify(d.split("-")[0]))),
);
if (dirs.length === 0) throw new Error(`No libraries found in ${SOURCE}`);
for (const d of dirs) await importLibrary(d);
