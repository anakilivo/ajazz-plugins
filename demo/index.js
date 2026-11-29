"use strict";

// Гифки для README плагинов: node demo [plugin…] → <plugin>/docs/demo.gif
// Без аргументов — все плагины.

const path = require("path");
const { build } = require("./lib");

const PLUGINS = ["mixer", "github", "jira", "yamusic"];

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : PLUGINS;
  for (const name of names) {
    if (!PLUGINS.includes(name)) throw new Error(`неизвестный плагин: ${name}`);
    const scenario = await require(`./${name}`)();
    const out = path.join(__dirname, "..", name, "docs", "demo.gif");
    const { frames, bytes, width, height } = await build({ out, ...scenario });
    console.log(`${name}: ${width}×${height}, ${frames} кадров, ${(bytes / 1024).toFixed(0)} КБ → ${path.relative(process.cwd(), out)}`);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
