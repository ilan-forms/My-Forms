/* סימון גרסת בדיקה שלב 3 (ה-SW עצמו לא מוחלף בגרסת הבדיקה) */
(function(){
  function add(){
    if(document.getElementById("stage3Badge")) return;
    var b=document.createElement("div"); b.id="stage3Badge";
    b.style.cssText="position:fixed;top:8px;inset-inline-start:8px;z-index:99999;background:#b45309;color:#fff;border-radius:999px;padding:6px 12px;font-size:14px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.3)";
    b.textContent="גרסת בדיקה – שלב 3 · v3";
    document.body.appendChild(b);
  }
  if(document.body) add(); else document.addEventListener("DOMContentLoaded",add);
})();
