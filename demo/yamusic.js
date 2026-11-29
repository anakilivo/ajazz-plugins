"use strict";

// Яндекс Музыка: «Сейчас играет» с волной на крутилке и клавиши плеера.

const render = require("../yamusic/com.anakilivo.streamdock.yamusic.sdPlugin/plugin/render");
const { png } = require("./lib");

const FPS_MS = 120;
const BANDS = 24; // как в spectrum.js

/** Обложка-абстракция: градиент и круги в цветах палитры. */
async function cover(colors, seed) {
  const [a, b, c] = colors;
  const uri = "data:image/png;base64," + await png(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="#0b0b12"/></linearGradient></defs>
    <rect width="200" height="200" fill="url(#g)"/>
    <circle cx="${60 + seed * 50}" cy="70" r="52" fill="${b}" opacity="0.85"/>
    <circle cx="140" cy="${130 - seed * 30}" r="38" fill="${c}" opacity="0.9"/>
    <rect x="24" y="160" width="120" height="8" rx="4" fill="#fff" opacity="0.6"/></svg>`);
  return { uri, colors };
}

module.exports = async function yamusic() {
  const tracks = [
    { title: "Ночной город", artist: "Синтвейв FM", duration: 214, cover: await cover(["#7c3aed", "#ec4899", "#f9a8d4"], 0) },
    { title: "Тёплый ветер", artist: "Лето в Сочи", duration: 187, cover: await cover(["#0ea5e9", "#22d3ee", "#a7f3d0"], 1) },
  ];
  const state = { status: "ok", ready: true, playing: true, liked: false, shuffle: false, repeat: "off", position: 42 };
  let track = tracks[0];

  // Волна: детерминированные «полосы» с плавным спадом, как в spectrum.js.
  const level = new Float32Array(BANDS), peak = new Float32Array(BANDS);
  let tick = 0;
  function wave() {
    tick++;
    for (let i = 0; i < BANDS; i++) {
      const base = 0.85 - i / BANDS * 0.55;
      const target = state.playing
        ? Math.max(0.05, base * (0.55 + 0.45 * Math.sin(tick * 0.9 + i * 0.7) * Math.cos(tick * 0.37 + i * 1.9)))
        : 0;
      level[i] = target > level[i] ? level[i] + (target - level[i]) * 0.75 : level[i] + (target - level[i]) * 0.35;
      peak[i] = Math.max(level[i], peak[i] - 0.06);
    }
    return { level, peak };
  }

  const scenes = [];
  function frames(caption, count, extra = {}) {
    for (let i = 0; i < count; i++) {
      if (state.playing) state.position += FPS_MS / 1000;
      const s = { ...state, title: track.title, artist: track.artist, duration: track.duration };
      scenes.push({
        caption, ms: FPS_MS,
        // Нажатие показываем первые несколько кадров.
        ...(i < 3 ? extra : {}),
        strips: [render.nowPlaying(s, track.cover, wave(), { style: "bars", colors: "cover", text: "full" }, tick * FPS_MS)],
        keys: [
          render.coverKey(s, track.cover),
          render.controlKey("previous", s),
          render.controlKey("playPause", s),
          render.controlKey("next", s),
          render.controlKey("like", s),
          render.controlKey("repeat", s),
        ],
      });
    }
  }

  frames("Яндекс Музыка: трек, обложка и волна под музыку", 16);

  track = tracks[1];
  state.position = 0;
  frames("Клавиши плеера: следующий трек", 12, { press: { key: 3 } });

  state.liked = true;
  frames("Касание экрана — лайк", 12, { press: { strip: 0 } });

  for (let i = 0; i < 3; i++) {
    state.position += 10;
    frames("Поворот крутилки — перемотка", 4, { turn: { knob: 0, ticks: 1 } });
  }

  state.playing = false;
  frames("Нажатие крутилки — пауза", 12, { press: { knob: 0 } });

  state.playing = true;
  frames("…или клавиша «Пауза / играть»", 12, { press: { key: 2 } });

  state.repeat = "all";
  frames("Повтор: выкл → список → один трек", 6, { press: { key: 5 } });
  state.repeat = "one";
  frames("Повтор: выкл → список → один трек", 10, { press: { key: 5 } });

  return { keys: 6, knobs: 1, scenes };
};
