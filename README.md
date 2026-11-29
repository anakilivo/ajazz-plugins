# AJAZZ Stream Dock plugins

Плагины для AJAZZ Stream Dock (проверяются на AKP05E Pro). Каждый плагин — в своей папке
со своими исходниками, скриптами сборки и README.

| Папка | Плагин | Платформы |
|---|---|---|
| [`mixer/`](mixer/README.md) | Audio Mixer — громкость/mute устройств и приложений, переключение устройств | macOS, Windows |
| [`github/`](github/README.md) | GitHub — PR на ревью, мои PR со статусом CI, лента PR на крутилке | macOS, Windows |
| [`jira/`](jira/README.md) | Jira — мои тикеты в спринте: счётчик на клавише, лента со статусами на крутилке | macOS, Windows |
| [`yamusic/`](yamusic/README.md) | Яндекс Музыка — обложка, трек и волна под музыку на крутилке, клавиши плеера | macOS, Windows |

## Скачать

Готовые архивы — в [Releases](https://github.com/anakilivo/ajazz-plugins/releases): у каждого плагина
свои релизы (`mixer-v…`), в каждом — архивы для macOS и Windows и инструкция по установке.

Релизы собирает GitHub Actions: пуш в `master` с изменениями в папке плагина создаёт новый релиз
`<папка>-v<major.minor>.<номер сборки>`. `major.minor` берётся из `manifest.json` — поднимайте его вручную,
когда нужно; номер сборки ставится сам. Workflow плагина — `.github/workflows/<папка>.yml`; для нового
плагина скопируйте `mixer.yml` и поменяйте `PLUGIN_DIR`, `PLUGIN_ID`, `TITLE` и шаги сборки.

## Язык

Плагины говорят по-русски или по-английски — как Stream Dock (язык меняется в его настройках):
русский для `ru`, для остальных языков — английский.

- Названия и подсказки действий в списке Stream Dock — `en.json` / `ru.json` рядом с `manifest.json`
  (в самом `manifest.json` — английский, на случай других языков).
- Тексты на клавишах и полосе — `tr("…", "…")` из `plugin/i18n.js`; язык берётся из `-info` при запуске.
- Property Inspector — тот же `tr()` в общем JS настроек; язык из `appInfo` при подключении.

## Структура плагина

```
<plugin>/
  <id>.sdPlugin/   то, что устанавливается в Stream Dock (manifest.json, код, картинки)
  native/          нативные помощники, если нужны
  scripts/         сборка и установка
  docs/demo.gif    гифка для README (генерируется, см. ниже)
  README.md
```

## Гифки для README

`demo/` рисует гифку каждого плагина его же `render.js` на макете устройства: сценарий (повороты,
нажатия, подписи) — в `demo/<папка>.js`. После изменений в картинках плагина пересоберите:

```sh
(cd demo && npm install)
node demo            # все плагины → <папка>/docs/demo.gif
node demo mixer      # один плагин
DEMO_PNG=/tmp/frames node demo mixer   # плюс кадры в PNG для проверки
```

Изменения только в `docs/` и `README.md` плагина релиз не запускают.

## Полезное про Stream Dock

- Плагины: macOS `~/Library/Application Support/HotSpot/StreamDock/plugins/`, Windows `%APPDATA%\HotSpot\StreamDock\plugins\`.
- Логи приложения: `…/HotSpot/StreamDock/logs/`.
- Картинки для клавиш и полосы отдавать в PNG: SVG Stream Dock не показывает (чёрный квадрат).
- Сегмент сенсорной полосы над крутилкой — 176×112, клавиша — 144×144.
- В `manifest.json` пути к иконкам указывать с расширением `.png`.
- Плагин запускается встроенным Node 20; если убить его процесс, Stream Dock перезапустит плагин сам.
  Изменения в `manifest.json` подхватываются только при перезапуске приложения.
