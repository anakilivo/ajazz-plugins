"use strict";

// Audio Mixer: громкость и mute на крутилках, mute на клавишах, выбор устройства.

const render = require("../mixer/com.anakilivo.streamdock.mixer.sdPlugin/plugin/render");
const { png } = require("./lib");

module.exports = async function mixer() {
  const appIcon = await png(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb7185"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs>
    <rect width="64" height="64" rx="14" fill="url(#g)"/>
    <path d="M26 44V20l18-4v24" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/>
    <circle cx="21" cy="44" r="6" fill="#fff"/><circle cx="39" cy="40" r="6" fill="#fff"/></svg>`);

  const outputs = [
    { name: "Динамики MacBook", volume: 0.4, muted: false },
    { name: "AirPods Pro", volume: 0.55, muted: false },
    { name: "Мониторы", volume: 0.3, muted: false },
  ];
  const mic = { name: "Микрофон", volume: 0.7, muted: false };
  const app = { name: "Музыка", volume: 0.65, muted: false };
  let current = 0;
  let preview = null;

  const scenes = [];
  function frame(caption, ms, extra = {}) {
    const out = outputs[current];
    const shownDevice = outputs[preview ?? current];
    scenes.push({
      caption, ms, ...extra,
      strips: [
        render.channel({ scope: "output", ...out }),
        render.channel({ scope: "input", ...mic }),
        render.app({ ...app, icon: appIcon, running: true }),
        render.device({ scope: "output", name: shownDevice.name, index: preview ?? current, total: outputs.length, preview: preview != null }),
      ],
      keys: [
        render.channelKey({ scope: "output", ...out }),
        render.channelKey({ scope: "input", ...mic }),
        render.appKey({ ...app, icon: appIcon, running: true }),
        render.device({ scope: "output", name: out.name, onKey: true }),
      ],
    });
  }

  frame("Audio Mixer: громкость, mute и устройства", 1600);

  for (let i = 0; i < 4; i++) {
    outputs[current].volume = Math.round((outputs[current].volume + 0.05) * 100) / 100;
    frame("Поворот крутилки — громкость", 280, { turn: { knob: 0, ticks: 1 } });
  }
  frame("Поворот крутилки — громкость", 700);

  mic.muted = true;
  frame("Нажатие крутилки — mute", 1000, { press: { knob: 1 } });
  frame("Нажатие крутилки — mute", 700);

  mic.muted = false;
  frame("Или клавиша «Mute канала» — на любом Stream Dock", 1000, { press: { key: 1 } });
  frame("Или клавиша «Mute канала» — на любом Stream Dock", 900);

  app.muted = true;
  frame("«Mute приложения» — звук одного приложения", 1000, { press: { key: 2 } });
  frame("«Mute приложения» — звук одного приложения", 1000);

  for (const ticks of [1, 1, -1]) {
    preview = ((preview ?? current) + ticks + outputs.length) % outputs.length;
    frame("Выбор устройства: поворот — листать", 750, { turn: { knob: 3, ticks } });
  }
  frame("Выбор устройства: поворот — листать", 500);

  current = preview;
  preview = null;
  frame("…нажатие — сделать основным", 1400, { press: { knob: 3 } });
  frame("…нажатие — сделать основным", 600);

  current = (current + 1) % outputs.length;
  frame("Клавиша «Следующее устройство»", 1000, { press: { key: 3 } });
  frame("Клавиша «Следующее устройство»", 1600);

  return { keys: 4, knobs: 4, scenes };
};
