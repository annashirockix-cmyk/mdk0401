"use strict";

// Пустые оболочки дисциплин. Структура и материалы будут добавляться преподавателем
// через конструктор курса; здесь намеренно нет демонстрационных тем и лекций.
(function () {
  var emptyCourses = [
    { id: "SAPR", shortName: "САПР", title: "САПР — системы автоматизированного проектирования", module: "Учебная дисциплина", description: "Пустая дисциплина для последующего наполнения темами, лекциями, практическими и контрольными материалами." },
    { id: "OTP", shortName: "Оформление ТП", title: "Оформление технологических процессов", module: "Учебная дисциплина", description: "Пустая дисциплина для последующего наполнения темами, лекциями, практическими и контрольными материалами." },
    { id: "NALADKA", shortName: "Наладка", title: "Наладка технологического оборудования", module: "Учебная дисциплина", description: "Пустая дисциплина для последующего наполнения темами, лекциями, практическими и контрольными материалами." }
  ];
  window.MDK_DATA = window.MDK_DATA || {};
  emptyCourses.forEach(function (course) {
    if (!window.MDK_DATA[course.id]) {
      window.MDK_DATA[course.id] = {
        id: course.id,
        shortName: course.shortName,
        title: course.title,
        module: course.module,
        description: course.description,
        sections: []
      };
    }
  });
})();
