"use strict";

// Гифки для README: настоящие картинки из render.js плагина на макете устройства
// (ряд клавиш + сенсорная полоса с крутилками). Сценарий — список кадров:
//   { keys: [img], strips: [img], press: { key | knob | strip: i }, turn: { knob: i, ticks },
//     caption, ms }
// img — то, что возвращает render.js плагина: { svg, width, height }.

const fs = require("fs");
const path = require("path");
const { GIFEncoder, quantize, applyPalette } = require("gifenc");

const FONTS = ["Arial.ttf", "Arial Bold.ttf"].map((f) => path.join("/System/Library/Fonts/Supplemental", f));
const FONT = `font-family="Helvetica Neue, Helvetica, Arial, sans-serif"`;

const KEY = 104; // клавиша 144×144 на макете
const STRIP_K = 0.8; // сегмент полосы 176×112 → 141×90
const SEG = { w: 176 * STRIP_K, h: 112 * STRIP_K };
const KNOB_R = 24;
const PAD = 28;
const GAP = 14;
const CAPTION_H = 64;
const MIN_W = 600; // чтобы влезла подпись, даже если клавиш мало

const C = {
  page: "#121216",
  body: "#232329",
  edge: "#34343c",
  knob: "#3a3a42",
  knobHi: "#55555f",
  mark: "#e8e8ee",
  press: "#ffffff",
  turn: "#38bdf8",
  text: "#f0f0f5",
};

let resvg;
async function loadResvg() {
  resvg ??= (async () => {
    const { initWasm, Resvg } = require("@resvg/resvg-wasm");
    await initWasm(fs.readFileSync(require.resolve("@resvg/resvg-wasm/index_bg.wasm")));
    return { Resvg, fontBuffers: FONTS.filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f)) };
  })();
  return resvg;
}

async function render(svg) {
  const { Resvg, fontBuffers } = await loadResvg();
  const r = new Resvg(svg, { font: { fontBuffers, loadSystemFonts: false, defaultFontFamily: "Arial" } });
  const image = r.render();
  const out = { width: image.width, height: image.height, pixels: Uint8Array.from(image.pixels), png: image.asPng() };
  image.free();
  r.free();
  return out;
}

/** SVG → PNG base64: для обложек и иконок приложений в сценариях. */
async function png(svg) {
  return Buffer.from((await render(svg)).png).toString("base64");
}

/** Вкладывает картинку плагина в макет: свои размеры и уникальные id (у вложенных SVG они пересекаются). */
let nest = 0;
function place(img, x, y, w, h) {
  const p = `n${nest++}_`;
  return img.svg
    .replace(/\bid="([^"]+)"/g, `id="${p}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${p}$1"`)
    .replace(/<svg\b([^>]*?)\swidth="[^"]*"\s+height="[^"]*"/, `<svg$1 x="${x}" y="${y}" width="${w}" height="${h}"`);
}

function layout(keys, knobs) {
  const keysW = keys * KEY + (keys - 1) * GAP;
  const stripW = knobs * SEG.w;
  const bodyW = Math.round(Math.max(keysW, stripW) + PAD * 2);
  const width = Math.max(bodyW, MIN_W);
  const keysY = PAD;
  const stripY = keys ? keysY + KEY + 26 : PAD;
  const knobY = stripY + SEG.h + 22 + KNOB_R;
  const bodyH = Math.round((knobs ? knobY + KNOB_R : keysY + KEY) + PAD);
  return {
    width,
    height: bodyH + CAPTION_H,
    bodyH,
    bodyX: (width - bodyW) / 2,
    bodyW,
    keyX: (i) => (width - keysW) / 2 + i * (KEY + GAP),
    keysY,
    segX: (i) => (width - stripW) / 2 + i * SEG.w,
    stripX: (width - stripW) / 2,
    stripW,
    stripY,
    knobY,
  };
}

/** Дуга со стрелкой вокруг крутилки — направление поворота. */
function turnArrow(cx, cy, ticks) {
  const r = KNOB_R + 8;
  const dir = ticks > 0 ? 1 : -1;
  const a0 = -90 - dir * 50, a1 = -90 + dir * 50;
  const pt = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
  const tip = pt(a1 + dir * 4);
  const back = (a) => pt(a1 - dir * 14 + a);
  const [bx1, by1] = [back(0)[0] + (cx - back(0)[0]) * 0.22, back(0)[1] + (cy - back(0)[1]) * 0.22];
  const [bx2, by2] = [back(0)[0] - (cx - back(0)[0]) * 0.22, back(0)[1] - (cy - back(0)[1]) * 0.22];
  return `<path d="M${x0} ${y0} A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${x1} ${y1}" fill="none" stroke="${C.turn}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M${bx1} ${by1} L${tip[0]} ${tip[1]} L${bx2} ${by2}" fill="none" stroke="${C.turn}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function frameSvg(L, scene, angles) {
  const { keys = [], strips = [], press = {}, turn, caption = "" } = scene;
  let body = `<rect width="${L.width}" height="${L.height}" fill="${C.page}"/>` +
    `<rect x="${L.bodyX + 4}" y="4" width="${L.bodyW - 8}" height="${L.bodyH - 8}" rx="22" fill="${C.body}" stroke="${C.edge}" stroke-width="2"/>`;

  keys.forEach((img, i) => {
    const pressed = press.key === i;
    const s = pressed ? KEY * 0.92 : KEY;
    const x = L.keyX(i) + (KEY - s) / 2, y = L.keysY + (KEY - s) / 2;
    body += `<clipPath id="k${i}"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="12"/></clipPath>` +
      `<g clip-path="url(#k${i})">${place(img, x, y, s, s)}</g>`;
    if (pressed) body += `<rect x="${L.keyX(i) - 4}" y="${L.keysY - 4}" width="${KEY + 8}" height="${KEY + 8}" rx="15" fill="none" stroke="${C.press}" stroke-width="3"/>`;
  });

  if (strips.length) {
    body += `<clipPath id="strip"><rect x="${L.stripX}" y="${L.stripY}" width="${L.stripW}" height="${SEG.h}" rx="10"/></clipPath><g clip-path="url(#strip)">`;
    strips.forEach((img, i) => (body += place(img, L.segX(i), L.stripY, SEG.w, SEG.h)));
    for (let i = 1; i < strips.length; i++) {
      body += `<rect x="${L.segX(i) - 1}" y="${L.stripY}" width="2" height="${SEG.h}" fill="${C.body}"/>`;
    }
    body += "</g>";
    if (press.strip != null) {
      body += `<rect x="${L.segX(press.strip) + 2}" y="${L.stripY + 2}" width="${SEG.w - 4}" height="${SEG.h - 4}" rx="9" fill="none" stroke="${C.press}" stroke-width="3"/>` +
        `<circle cx="${L.segX(press.strip) + SEG.w / 2}" cy="${L.stripY + SEG.h / 2}" r="16" fill="${C.press}" opacity="0.35"/>`;
    }

    strips.forEach((_, i) => {
      const cx = L.segX(i) + SEG.w / 2, cy = L.knobY;
      const pressed = press.knob === i;
      const a = ((angles[i] || 0) * Math.PI) / 180;
      body += `<circle cx="${cx}" cy="${cy}" r="${pressed ? KNOB_R - 2 : KNOB_R}" fill="${pressed ? C.knobHi : C.knob}" stroke="${C.edge}" stroke-width="2"/>` +
        `<line x1="${cx + Math.sin(a) * 8}" y1="${cy - Math.cos(a) * 8}" x2="${cx + Math.sin(a) * (KNOB_R - 6)}" y2="${cy - Math.cos(a) * (KNOB_R - 6)}" stroke="${C.mark}" stroke-width="3" stroke-linecap="round"/>`;
      if (pressed) body += `<circle cx="${cx}" cy="${cy}" r="${KNOB_R + 5}" fill="none" stroke="${C.press}" stroke-width="3"/>`;
      if (turn?.knob === i && turn.ticks) body += turnArrow(cx, cy, turn.ticks);
    });
  }

  body += `<text x="${L.width / 2}" y="${L.bodyH + 40}" ${FONT} font-size="20" fill="${C.text}" text-anchor="middle">${caption}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${L.width}" height="${L.height}" viewBox="0 0 ${L.width} ${L.height}">${body}</svg>`;
}

/**
 * Собирает GIF из сценария.
 * @param out    путь к .gif
 * @param keys   сколько клавиш на макете, knobs — сколько крутилок
 * @param scenes кадры (см. в начале файла); scene.ms — длительность кадра
 */
async function build({ out, keys, knobs, scenes }) {
  const L = layout(keys, knobs);
  const angles = [];
  const frames = [];
  for (const scene of scenes) {
    if (scene.turn) angles[scene.turn.knob] = (angles[scene.turn.knob] || 0) + scene.turn.ticks * 30;
    const svg = frameSvg(L, scene, angles);
    // Одинаковые кадры подряд склеиваем — GIF меньше.
    if (frames.length && frames[frames.length - 1].svg === svg) frames[frames.length - 1].ms += scene.ms;
    else frames.push({ svg, ms: scene.ms });
  }

  const gif = GIFEncoder();
  for (const [i, { svg, ms }] of frames.entries()) {
    const { width, height, pixels, png } = await render(svg);
    // DEMO_PNG=<папка> — сохранить кадры для проверки.
    if (process.env.DEMO_PNG) {
      fs.mkdirSync(process.env.DEMO_PNG, { recursive: true });
      fs.writeFileSync(path.join(process.env.DEMO_PNG, `${path.basename(path.dirname(path.dirname(out)))}-${String(i).padStart(2, "0")}.png`), png);
    }
    const palette = quantize(pixels, 256);
    gif.writeFrame(applyPalette(pixels, palette), width, height, { palette, delay: ms });
  }
  gif.finish();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, gif.bytes());
  return { frames: frames.length, bytes: gif.bytes().length, width: L.width, height: L.height };
}

module.exports = { build, png };
