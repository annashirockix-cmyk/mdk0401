"use strict";
(function(){
  const hints={
    lectureBody:"Текст лекции. Используйте ленту редактора для заголовков, списков, таблиц, ссылок, изображений и видео. Сохраняйте лекцию перед прикреплением файлов.",
    lectureFileInput:"К лекции можно прикрепить PDF, DOC или DOCX до 3,5 МБ. Видео MP4, WEBM или MOV — до 150 МБ; оно загружается частями в закрытое хранилище портала. Если связь оборвётся, выберите тот же файл повторно для продолжения.",
    courseFileStorage:"Выберите место хранения документов. Личные облака Google Drive, Яндекс Диск, OneDrive или Dropbox появляются здесь после подключения. Это относится к документам PDF/DOC/DOCX; видео пока хранится в защищённом Google Drive портала.",
    courseFileInput:"Документы к теме: только PDF, DOC или DOCX, размером до 3,5 МБ. Доступ студенту выдаётся после проверки его прав на дисциплину и тему.",
    examQuestionType:"Выберите формат ответа: один или несколько вариантов, верно/неверно, число с допуском, короткий текст, последовательность или соответствия.",
    examQuestionOptions:"Для вариантов ответа вводите по одному варианту на строку. Не добавляйте буквы А/Б вручную — портал формирует варианты сам.",
    examQuestionCorrect:"Для вариантов ответа укажите номера начиная с 1. Для множественного выбора перечислите номера через запятую. Для числового и текстового заданий введите эталонный ответ.",
    examQuestionExtra:"Для последовательности укажите элементы по одному на строку. Для соответствий используйте формат: левая часть | правая часть. Нужно не менее двух элементов или пар.",
    examQuestionTolerance:"Допустимое отклонение от эталонного числового ответа. Например, при ответе 12,5 и допуске 0,1 будут приняты значения от 12,4 до 12,6.",
    examFileInput:"Методические материалы к выбранному банку экзамена. Поддерживаются PDF, DOC и DOCX до 3,5 МБ каждый."
  };
  let styleAdded=false;
  function addStyle(){
    if(styleAdded||document.getElementById("courseEditorHelpStyles"))return;
    const style=document.createElement("style");style.id="courseEditorHelpStyles";
    style.textContent=".ce-context-help{display:inline-block;position:relative;vertical-align:middle;margin:0 0 0 6px;font-size:13px}.ce-context-help>summary{list-style:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border:1px solid var(--border,#bbb);border-radius:50%;font-weight:700;color:var(--accent,#315f9b);cursor:pointer;user-select:none}.ce-context-help>summary::-webkit-details-marker{display:none}.ce-context-help>div{position:absolute;z-index:30;top:24px;left:0;width:min(300px,78vw);padding:10px 12px;border:1px solid var(--border,#bbb);border-radius:10px;background:var(--card,#fff);color:var(--text,#222);box-shadow:0 8px 24px #0002;font-size:13px;line-height:1.45;font-weight:400}.ce-context-help[open]>summary{background:var(--surface-2,var(--border,#eee))}";
    document.head.appendChild(style);styleAdded=true;
  }
  function decorate(){
    const app=document.getElementById("app");
    if(!app||!app.querySelector("#editorCourse"))return;
    addStyle();
    Object.keys(hints).forEach(function(id){
      const field=app.querySelector("#"+id);
      if(!field||field.dataset.ceHelpAdded==="1")return;
      const help=document.createElement("details");help.className="ce-context-help";help.dataset.ceHelpFor=id;
      const summary=document.createElement("summary");summary.textContent="?";summary.setAttribute("aria-label","Подсказка: "+(field.getAttribute("aria-label")||id));summary.setAttribute("title","Показать подсказку");
      const content=document.createElement("div");content.textContent=hints[id];
      help.append(summary,content);
      const label=field.closest("label")||field.previousElementSibling;
      if(label&&label.tagName==="LABEL")label.insertAdjacentElement("afterend",help);
      else field.insertAdjacentElement("beforebegin",help);
      field.dataset.ceHelpAdded="1";
    });
  }
  const original=window.renderCourseEditorPage;
  if(typeof original==="function"){
    window.renderCourseEditorPage=function(){
      const result=original.apply(this,arguments);
      decorate();
      return result;
    };
  }
  document.addEventListener("DOMContentLoaded",decorate);
  window.addEventListener("hashchange",function(){if((location.hash||"").indexOf("course-editor")>=0)window.setTimeout(decorate,0);});
})();
