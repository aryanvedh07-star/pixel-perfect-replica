#!/usr/bin/env node
/**
 * Generates the decorative media that the recovered landing markup requests from
 * /__l5e/assets-v1/<asset-id>/<file>.
 *
 * The original photography and video were never committed to this repository — only
 * the `*.asset.json` metadata manifests were. Rather than editing the recovered
 * markup (and risking its GSAP layout), this script writes locally generated,
 * brand-coloured stand-ins to the exact paths the markup already requests.
 *
 * Sources of truth:
 *   - src/assets/reference/*.asset.json  → url (target path) + original_filename
 *   - src/components/avenor/reference-markup.html → which files are actually used
 *
 * Fonts (Anton, Work Sans) are genuine open-source (SIL OFL) families fetched from the
 * google/fonts repository; everything else is generated artwork, never a stand-in
 * claimed to be the original photograph.
 *
 * Idempotent: existing files are left untouched unless --force is passed.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { dirname, join, basename } from "node:path";

const ROOT = process.cwd();
const MANIFEST_DIR = join(ROOT, "src/assets/reference");
const PUBLIC_DIR = join(ROOT, "public");
const FORCE = process.argv.includes("--force");

const CREAM = "#fef8f1";
const DARK = "#270f03";
const ORANGE = "#ff812d";
const TEAL = "#89dde4";
const SAND = "#ffe9cf";
const PLUM = "#3d1a08";
const INK = "#150802";

const tmpDir = join(ROOT, "node_modules/.cache/avenor-assets");
mkdirSync(tmpDir, { recursive: true });

let tmpCounter = 0;
const tmp = (name) => join(tmpDir, `${tmpCounter++}-${name}.png`);

function im(args) {
  execFileSync("convert", args, { stdio: ["ignore", "ignore", "pipe"] });
}

/** Oversized gradient canvas, rotated, then centre-cropped to the target size. */
function gradient(w, h, from, to, angle = 90) {
  const out = tmp(`grad-${w}x${h}`);
  const big = Math.ceil(Math.hypot(w, h) * 1.4);
  im(["-size", `${big}x${big}`, `gradient:${from}-${to}`, "-rotate", String(angle), "-gravity", "center", "-crop", `${w}x${h}+0+0`, "+repage", out]);
  return out;
}

/** Transparent layer with soft blurred blobs, each with its own fill, blur and opacity. */
function blobs(w, h, list) {
  if (!list.length) return tmp("empty");
  const layers = list.map((b) => {
    const layer = tmp("blob");
    im([
      "-size", `${w}x${h}`, "xc:none",
      "-fill", b.color,
      "-draw", `ellipse ${Math.round(b.cx * w)},${Math.round(b.cy * h)} ${Math.round(b.rx * w)},${Math.round(b.ry * h)} 0,360`,
      "-blur", `0x${b.blur ?? 40}`,
      ...(b.opacity === undefined ? [] : ["-channel", "A", "-evaluate", "multiply", String(b.opacity), "+channel"]),
      layer,
    ]);
    return layer;
  });
  const out = tmp(`blobs-${w}x${h}`);
  im(stack(layers, out));
  return out;
}

/** `convert` needs one -composite per additional layer, in order. */
function stack(layers, output, extra = []) {
  const args = [layers[0]];
  for (const layer of layers.slice(1)) args.push(layer, "-compose", "over", "-composite");
  args.push(...extra, output);
  return args;
}

/** Transparent layer built from ImageMagick draw primitives. */
function shapes(w, h, draw, fill = DARK, extra = []) {
  const out = tmp(`shapes-${w}x${h}`);
  im(["-size", `${w}x${h}`, "xc:none", "-fill", fill, "-draw", draw, ...extra, out]);
  return out;
}

function composite(w, h, layers, output) {
  void w;
  void h;
  im(stack(layers, output, ["-quality", "60"]));
}

function writeAvif(output, layers, w, h) {
  mkdirSync(dirname(output), { recursive: true });
  composite(w, h, layers, output);
}

const RECIPES = {
  sky: (w = 1600, h = 900) => [
    gradient(w, h, TEAL, CREAM, 100),
    blobs(w, h, [
      { cx: 0.2, cy: 0.32, rx: 0.26, ry: 0.14, color: "#fef8f1", blur: 55, opacity: 0.75 },
      { cx: 0.62, cy: 0.22, rx: 0.3, ry: 0.12, color: "#ffffff", blur: 60, opacity: 0.6 },
      { cx: 0.85, cy: 0.6, rx: 0.28, ry: 0.2, color: "#fef8f1", blur: 70, opacity: 0.5 },
      { cx: 0.35, cy: 0.85, rx: 0.45, ry: 0.18, color: SAND, blur: 60, opacity: 0.55 },
    ]),
  ],
  can: (w = 520, h = 760) => [
    shapes(w, h, `roundrectangle ${w * 0.22},${h * 0.06} ${w * 0.78},${h * 0.94} ${w * 0.09},${w * 0.09}`, TEAL),
    blobs(w, h, [
      { cx: 0.36, cy: 0.34, rx: 0.1, ry: 0.2, color: "#ffffff", blur: 26, opacity: 0.75 },
      { cx: 0.64, cy: 0.78, rx: 0.12, ry: 0.1, color: ORANGE, blur: 30, opacity: 0.85 },
    ]),
  ],
  chair: (w = 560, h = 780) => [
    shapes(w, h, `roundrectangle ${w * 0.18},${h * 0.08} ${w * 0.82},${h * 0.62} ${w * 0.1},${w * 0.1}`, DARK),
    shapes(w, h, `rectangle ${w * 0.24},${h * 0.6} ${w * 0.34},${h * 0.94} rectangle ${w * 0.66},${h * 0.6} ${w * 0.76},${h * 0.94}`, DARK),
    blobs(w, h, [{ cx: 0.42, cy: 0.28, rx: 0.16, ry: 0.12, color: ORANGE, blur: 30, opacity: 0.5 }]),
  ],
  headphones: (w = 620, h = 620) => [
    shapes(w, h, `ellipse ${w * 0.5},${h * 0.52} ${w * 0.42},${h * 0.42} 0,360`, DARK),
    shapes(w, h, `ellipse ${w * 0.5},${h * 0.52} ${w * 0.3},${h * 0.3} 0,360`, DARK),
    blobs(w, h, [
      { cx: 0.5, cy: 0.5, rx: 0.26, ry: 0.26, color: TEAL, blur: 34, opacity: 0.9 },
      { cx: 0.24, cy: 0.56, rx: 0.08, ry: 0.16, color: ORANGE, blur: 24, opacity: 0.9 },
      { cx: 0.76, cy: 0.56, rx: 0.08, ry: 0.16, color: ORANGE, blur: 24, opacity: 0.9 },
    ]),
  ],
  watch: (w = 600, h = 600) => [
    shapes(w, h, `roundrectangle ${w * 0.42},${h * 0.02} ${w * 0.58},${h * 0.98} ${w * 0.05},${w * 0.05}`, DARK),
    shapes(w, h, `ellipse ${w * 0.5},${h * 0.5} ${w * 0.26},${w * 0.26} 0,360`, CREAM),
    blobs(w, h, [
      { cx: 0.5, cy: 0.5, rx: 0.19, ry: 0.19, color: TEAL, blur: 20, opacity: 0.95 },
      { cx: 0.5, cy: 0.5, rx: 0.06, ry: 0.06, color: ORANGE, blur: 10, opacity: 1 },
    ]),
  ],
  socks: (w = 560, h = 760) => [
    shapes(w, h, `roundrectangle ${w * 0.16},${h * 0.1} ${w * 0.5},${h * 0.9} ${w * 0.12},${w * 0.12}`, ORANGE),
    shapes(w, h, `roundrectangle ${w * 0.48},${h * 0.2} ${w * 0.84},${h * 0.92} ${w * 0.12},${w * 0.12}`, TEAL),
    blobs(w, h, [{ cx: 0.3, cy: 0.3, rx: 0.1, ry: 0.16, color: "#ffffff", blur: 26, opacity: 0.5 }]),
  ],
  tomato: (w = 600, h = 600) => [
    shapes(w, h, `ellipse ${w * 0.5},${h * 0.56} ${w * 0.32},${h * 0.3} 0,360`, "#e23b12"),
    shapes(w, h, `ellipse ${w * 0.5},${h * 0.24} ${w * 0.1},${h * 0.06} 0,360`, DARK),
    blobs(w, h, [{ cx: 0.38, cy: 0.44, rx: 0.09, ry: 0.07, color: "#ffffff", blur: 22, opacity: 0.55 }]),
  ],
  "letters-bundle-cutout": (w = 760, h = 620) => [
    shapes(w, h, `roundrectangle ${w * 0.06},${h * 0.16} ${w * 0.46},${h * 0.5} ${w * 0.04},${w * 0.04}`, ORANGE),
    shapes(w, h, `roundrectangle ${w * 0.34},${h * 0.3} ${w * 0.74},${h * 0.64} ${w * 0.04},${w * 0.04}`, TEAL),
    shapes(w, h, `roundrectangle ${w * 0.18},${h * 0.54} ${w * 0.58},${h * 0.88} ${w * 0.04},${w * 0.04}`, DARK),
  ],
  "face-1": (w = 620, h = 620) => portrait(w, h, SAND, DARK, 0.42),
  "face-2": (w = 620, h = 620) => portrait(w, h, TEAL, PLUM, 0.5),
  "face-3": (w = 620, h = 620) => portrait(w, h, ORANGE, INK, 0.38),
  "face-4": (w = 620, h = 620) => portrait(w, h, CREAM, DARK, 0.46),
  "face-5": (w = 620, h = 620) => portrait(w, h, SAND, PLUM, 0.55),
  "Frame-224": (w = 820, h = 820) => frame(w, h, TEAL, ORANGE, 20),
  "Frame-225": (w = 820, h = 820) => frame(w, h, ORANGE, CREAM, 135),
  "Frame-226": (w = 820, h = 820) => frame(w, h, SAND, PLUM, 250),
  "running.mp4": (w = 720, h = 900) => [gradient(w, h, PLUM, ORANGE, 120)],
};

// Running sequence: six gradient frames that read as motion when cross-faded.
for (let index = 1; index <= 6; index += 1) {
  RECIPES[`run${index}`] = (w = 480, h = 640) => [
    gradient(w, h, index % 2 ? ORANGE : TEAL, index % 2 ? PLUM : SAND, index * 32),
    blobs(w, h, [
      { cx: 0.5, cy: 0.1 + index * 0.12, rx: 0.3, ry: 0.16, color: CREAM, blur: 40, opacity: 0.6 },
      { cx: 0.5, cy: 0.9 - index * 0.1, rx: 0.2, ry: 0.1, color: DARK, blur: 40, opacity: 0.5 },
    ]),
  ];
}

function portrait(w, h, bg, ink, headScale) {
  const head = Math.min(w, h) * headScale * 0.5;
  return [
    gradient(w, h, bg, CREAM, 100),
    shapes(w, h, `ellipse ${w * 0.5},${h * 0.42} ${head},${head} 0,360`, ink),
    shapes(w, h, `ellipse ${w * 0.5},${h * 1.02} ${w * 0.34},${h * 0.26} 0,360`, ink),
  ];
}

function frame(w, h, a, b, angle) {
  return [
    gradient(w, h, a, b, angle),
    blobs(w, h, [
      { cx: 0.3, cy: 0.3, rx: 0.3, ry: 0.22, color: CREAM, blur: 55, opacity: 0.55 },
      { cx: 0.72, cy: 0.7, rx: 0.24, ry: 0.3, color: DARK, blur: 55, opacity: 0.45 },
    ]),
  ];
}

/** Shadows: soft dark shapes that the markup blends with multiply. */
function shadowOf(name, w, h) {
  const wide = name.includes("headphones") || name.includes("watch");
  return [
    blobs(w, h, [
      { cx: 0.5, cy: wide ? 0.78 : 0.84, rx: wide ? 0.34 : 0.3, ry: wide ? 0.14 : 0.1, color: "#000000", blur: 46, opacity: 0.55 },
    ]),
  ];
}

// Each shadow asset keeps the aspect of the object it sits under.
const SHADOW_SIZES = {
  "can-shadow": [520, 760],
  "chair-shadow": [560, 780],
  "face-5-shadow": [620, 620],
  "headphones-shadows": [620, 620],
  "socks-shadow": [560, 760],
  "tomato-shadow": [600, 600],
  "watch-shadow": [600, 600],
};

for (const [name, [w, h]] of Object.entries(SHADOW_SIZES)) {
  RECIPES[name] = () => shadowOf(name, w, h);
}

// The second sock in the pair: same silhouette, swapped palette.
RECIPES["socks-2"] = (w = 560, h = 760) => [
  shapes(w, h, `roundrectangle ${w * 0.16},${h * 0.1} ${w * 0.5},${h * 0.9} ${w * 0.12},${w * 0.12}`, TEAL),
  shapes(w, h, `roundrectangle ${w * 0.48},${h * 0.2} ${w * 0.84},${h * 0.92} ${w * 0.12},${w * 0.12}`, ORANGE),
  blobs(w, h, [{ cx: 0.7, cy: 0.34, rx: 0.1, ry: 0.16, color: "#ffffff", blur: 26, opacity: 0.45 }]),
];

function fontDownload(url, target) {
  if (existsSync(target) && !FORCE) return "exists";
  mkdirSync(dirname(target), { recursive: true });
  try {
    execFileSync("curl", ["-fsSL", "--max-time", "45", "-o", target, url], { stdio: ["ignore", "ignore", "pipe"] });
    const size = statSync(target).size;
    if (size < 20000) throw new Error(`suspiciously small font (${size} bytes)`);
    return `downloaded ${size} bytes`;
  } catch (error) {
    return `FAILED: ${error instanceof Error ? error.message : String(error)}`;
  }
}

const FONT_SOURCES = {
  "Anton-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf",
  "WorkSans-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/worksans/WorkSans%5Bwght%5D.ttf",
  "WorkSans-Medium.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/worksans/WorkSans%5Bwght%5D.ttf",
  "WorkSans-SemiBold.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/worksans/WorkSans%5Bwght%5D.ttf",
};

function main() {
  const manifests = readdirSync(MANIFEST_DIR).filter((file) => file.endsWith(".asset.json"));
  const report = [];

  for (const manifestFile of manifests) {
    const manifest = JSON.parse(readFileSync(join(MANIFEST_DIR, manifestFile), "utf8"));
    const url = String(manifest.url ?? "");
    const filename = String(manifest.original_filename ?? "");
    if (!url.startsWith("/__l5e/assets-v1/") || !filename) continue;

    const target = join(PUBLIC_DIR, url);
    const kind = basename(filename).replace(/\.[a-z0-9]+$/i, "");
    const isFont = /\.(ttf|woff2?|otf)$/i.test(filename);

    if (existsSync(target) && !FORCE) {
      report.push(`${filename}: exists`);
      continue;
    }

    if (isFont) {
      const source = FONT_SOURCES[filename];
      report.push(`${filename}: ${source ? fontDownload(source, target) : "no source"}`);
      continue;
    }

    if (/\.mp4$/i.test(filename)) {
      mkdirSync(dirname(target), { recursive: true });
      const frame = tmp("video-frame");
      im([...RECIPES["running.mp4"](), "-quality", "70", frame]);
      execFileSync("ffmpeg", [
        "-y", "-loop", "1", "-i", frame,
        "-vf", "scale=1440:1800,zoompan=z='min(zoom+0.0008,1.15)':d=96:s=720x900:fps=24,format=yuv420p",
        "-t", "4", "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-movflags", "+faststart", "-an", target,
      ], { stdio: ["ignore", "ignore", "pipe"] });
      report.push(`${filename}: generated ${statSync(target).size} bytes`);
      continue;
    }

    const recipe = RECIPES[kind];
    if (!recipe) {
      report.push(`${filename}: NO RECIPE (skipped)`);
      continue;
    }
    const layers = recipe();
    const [w, h] = dimensionsOf(layers[0]);
    writeAvif(target, layers, w, h);
    report.push(`${filename}: generated ${statSync(target).size} bytes (${w}x${h})`);
  }

  console.log(report.join("\n"));
  const missing = report.filter((line) => line.includes("NO RECIPE") || line.includes("FAILED"));
  if (missing.length) {
    console.error(`\n${missing.length} asset(s) not produced:\n${missing.join("\n")}`);
    process.exitCode = 1;
  }
}

function dimensionsOf(path) {
  const out = execFileSync("identify", ["-format", "%w %h", path]).toString().trim().split(" ");
  return [Number(out[0]), Number(out[1])];
}

main();
