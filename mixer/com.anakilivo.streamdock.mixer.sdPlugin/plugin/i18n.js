"use strict";

// Язык интерфейса — как у Stream Dock (application.language из -info):
// русский для ru, для всех остальных — английский.

let lang = "en";

function setLanguage(code) {
  lang = String(code || "").toLowerCase().startsWith("ru") ? "ru" : "en";
}

/** Строка на языке Stream Dock: tr("Нет устройства", "No device"). */
function tr(ru, en) {
  return lang === "ru" ? ru : en;
}

module.exports = { setLanguage, tr };
