"use strict";

// GitHub: счётчики на клавишах, лента PR на крутилке.

const render = require("../github/com.anakilivo.streamdock.github.sdPlugin/plugin/render");

module.exports = async function github() {
  const review = [
    { repo: "acme/web", number: 412, title: "Новая страница настроек профиля", author: "kate-dev", ci: "success", requested: true },
    { repo: "acme/api", number: 1088, title: "Кэш ответов для поиска", author: "m-orlov", ci: "pending", requested: true },
    { repo: "acme/mobile", number: 97, title: "Тёмная тема на экране входа", author: "sasha-k", ci: "failure", requested: false },
  ];
  const mine = [
    { repo: "acme/web", number: 415, title: "Исправить сброс фильтров при переходе назад", author: "me", ci: "pending" },
    { repo: "acme/api", number: 1091, title: "Логи запросов в JSON", author: "me", ci: "success" },
  ];
  let reviewAt = 0, mineAt = 0;

  const scenes = [];
  function frame(caption, ms, extra = {}) {
    const ci = mine.some((p) => p.ci === "failure") ? "failure" : mine.some((p) => p.ci === "pending") ? "pending" : "success";
    scenes.push({
      caption, ms, ...extra,
      keys: [
        render.counter({ kind: "review", status: "ok", count: review.length }),
        render.counter({ kind: "mine", status: "ok", count: mine.length, ci }),
      ],
      strips: [
        render.feed({ kind: "review", status: "ok", item: review[reviewAt], index: reviewAt, total: review.length }),
        render.feed({ kind: "mine", status: "ok", item: mine[mineAt], index: mineAt, total: mine.length }),
      ],
    });
  }

  frame("GitHub: PR на ревью и ваши PR", 1600);

  for (let i = 0; i < 2; i++) {
    reviewAt++;
    frame("Лента PR: поворот — листать", 1100, { turn: { knob: 0, ticks: 1 } });
  }
  frame("Касание экрана — открыть PR в браузере", 1300, { press: { strip: 0 } });
  frame("Касание экрана — открыть PR в браузере", 500);

  review.splice(reviewAt, 1);
  reviewAt = 0;
  frame("Нажатие крутилки — «посмотрел»: PR скрыт до новых коммитов", 1300, { press: { knob: 0 } });
  frame("Нажатие крутилки — «посмотрел»: PR скрыт до новых коммитов", 1200);

  mineAt = 1;
  frame("Свои PR — на второй крутилке, с CI каждого", 1200, { turn: { knob: 1, ticks: 1 } });
  mine[0].ci = "success";
  frame("Полоска на клавише — общий статус CI ваших PR", 1800);

  review.push({ repo: "acme/infra", number: 230, title: "Обновить Node до 22", author: "devops-bot", ci: "success", requested: true });
  frame("Новый запрос на ревью — счётчик обновится сам", 1800);

  frame("Нажатие клавиши — открыть список на GitHub", 1200, { press: { key: 0 } });
  frame("Нажатие клавиши — открыть список на GitHub", 1200);

  return { keys: 2, knobs: 2, scenes };
};
