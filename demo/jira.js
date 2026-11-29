"use strict";

// Jira: счётчик спринта на клавише, лента тикетов со статусами на крутилке.

const render = require("../jira/com.anakilivo.streamdock.jira.sdPlugin/plugin/render");

module.exports = async function jira() {
  const items = [
    { key: "WEB-214", title: "Форма оплаты не принимает карты Мир", status: "В работе", category: "indeterminate", type: "Ошибка" },
    { key: "WEB-220", title: "Экспорт отчёта в CSV", status: "Ревью", category: "indeterminate", type: "Задача" },
    { key: "WEB-231", title: "Подсказки в поиске по каталогу", status: "К выполнению", category: "new", type: "История" },
    { key: "WEB-236", title: "Обновить тексты писем о заказе", status: "К выполнению", category: "new", type: "Задача" },
  ];
  const total = 9;
  let at = 0;

  const scenes = [];
  function frame(caption, ms, extra = {}) {
    scenes.push({
      caption, ms, ...extra,
      keys: [render.sprint({ status: "ok", open: items.length, total, done: total - items.length })],
      strips: [render.feed({ status: "ok", item: items[at], index: at, total: items.length })],
    });
  }

  frame("Jira: ваши тикеты в текущем спринте", 1600);

  for (let i = 0; i < 3; i++) {
    at++;
    frame("Поворот крутилки — листать тикеты со статусами", 1000, { turn: { knob: 0, ticks: 1 } });
  }
  at--;
  frame("Поворот крутилки — листать тикеты со статусами", 1000, { turn: { knob: 0, ticks: -1 } });

  frame("Нажатие или касание экрана — открыть тикет", 1300, { press: { knob: 0 } });
  frame("Нажатие или касание экрана — открыть тикет", 600);

  items.splice(0, 1);
  at = Math.min(at, items.length - 1);
  frame("Тикет закрыт — счётчик и прогресс обновятся сами", 2000);

  frame("Нажатие клавиши — открыть список в Jira", 1200, { press: { key: 0 } });
  frame("Нажатие клавиши — открыть список в Jira", 1200);

  return { keys: 1, knobs: 1, scenes };
};
