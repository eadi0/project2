// Draws the MasalaKit icon (a masala packet with a steaming bowl) and writes every
// size the website and the app need. Run once after changing the art:
//   npx -y -p playwright node scripts/brand-icons.mjs   (or with Playwright installed)
import { writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const C = { haldi: "#F2A900", mirchi: "#B8321F", mirchiDark: "#7E2214", masala: "#4A2617", cream: "#FFF7E8" };

/** the packet, drawn in a 512×512 box; `scale` shrinks it around the centre */
function packet({ scale = 1, mono = false } = {}) {
  const fill = mono ? "#fff" : "url(#pk)";
  return `
  <g transform="translate(256 262) scale(${scale}) rotate(-6) translate(-256 -262)">
    ${mono ? "" : `<rect x="150" y="104" width="212" height="300" rx="26" fill="${C.mirchiDark}" opacity=".25" transform="translate(8 12)"/>`}
    <rect x="150" y="104" width="212" height="300" rx="26" fill="${fill}" ${mono ? 'mask="url(#hole)"' : ""}/>
    ${mono ? "" : `<g fill="#fff" opacity=".35">${Array.from({ length: 13 }, (_, i) => `<rect x="${160 + i * 15.5}" y="110" width="7" height="20" rx="2"/>`).join("")}</g>`}
    ${mono ? "" : `<circle cx="256" cy="268" r="74" fill="${C.cream}" stroke="${C.haldi}" stroke-width="12"/>`}
    <path d="M206 262 h100 a50 50 0 0 1 -100 0 z" fill="${mono ? "#fff" : C.masala}"/>
    <g fill="none" stroke="${mono ? "#fff" : C.mirchi}" stroke-width="8" stroke-linecap="round">
      <path d="M236 246 c-10 -12 10 -18 0 -32"/><path d="M256 244 c-10 -12 10 -18 0 -32"/><path d="M276 246 c-10 -12 10 -18 0 -32"/>
    </g>
  </g>`;
}

// monochrome (Android themed icon) uses only the alpha channel, so the label is a hole
const defs = `<defs><mask id="hole"><rect width="512" height="512" fill="#fff"/><circle cx="256" cy="268" r="80" fill="#000"/></mask><linearGradient id="pk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D9452C"/><stop offset="1" stop-color="${C.mirchi}"/></linearGradient></defs>`;
const svg = (body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${defs}${bg ?? ""}${body}</svg>`;

const square = (fill) => `<rect width="512" height="512" fill="${fill}"/>`;
const rounded = `<rect width="512" height="512" rx="112" fill="${C.haldi}"/>`;

const out = {
  // website
  "web/src/app/icon.svg": { svg: svg(packet({ scale: 1.05 }), rounded) },
  "web/public/icons/logo.svg": { svg: svg(packet({ scale: 1.05 }), rounded) },
  "web/src/app/favicon.ico": { svg: svg(packet({ scale: 1.05 }), rounded), size: 48 },
  "web/src/app/apple-icon.png": { svg: svg(packet({ scale: 0.95 }), square(C.haldi)), size: 180 },
  "web/public/icons/icon-192.png": { svg: svg(packet({ scale: 1.05 }), rounded), size: 192 },
  "web/public/icons/icon-512.png": { svg: svg(packet({ scale: 1.05 }), rounded), size: 512 },
  // maskable: art inside the central 80% safe zone, background to the edges
  "web/public/icons/maskable-512.png": { svg: svg(packet({ scale: 0.78 }), square(C.haldi)), size: 512 },
  // app (Expo)
  "mobile/assets/icon.png": { svg: svg(packet({ scale: 0.95 }), square(C.haldi)), size: 1024 },
  "mobile/assets/android-icon-foreground.png": { svg: svg(packet({ scale: 0.62 })), size: 1024 },
  "mobile/assets/android-icon-background.png": { svg: svg("", square(C.haldi)), size: 1024 },
  "mobile/assets/android-icon-monochrome.png": { svg: svg(packet({ scale: 0.62, mono: true })), size: 1024 },
  "mobile/assets/splash-icon.png": { svg: svg(packet({ scale: 1 })), size: 1024 },
  "mobile/assets/favicon.png": { svg: svg(packet({ scale: 1.05 }), rounded), size: 48 },
};

/** a one-image .ico that embeds the PNG (supported by every current browser) */
function icoFromPng(png, size) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); // reserved
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(1, 4); // one image
  head.writeUInt8(size, 6);
  head.writeUInt8(size, 7);
  head.writeUInt16LE(1, 10); // colour planes
  head.writeUInt16LE(32, 12); // bits per pixel
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18); // image offset
  return Buffer.concat([head, png]);
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, { svg: s, size }] of Object.entries(out)) {
  const path = resolve(root, file);
  mkdirSync(dirname(path), { recursive: true });
  if (file.endsWith(".svg")) {
    writeFileSync(path, s + "\n");
    continue;
  }
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${s.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`);
  const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  writeFileSync(path, file.endsWith(".ico") ? icoFromPng(png, size) : png);
}
await browser.close();
console.log(`wrote ${Object.keys(out).length} files`);
