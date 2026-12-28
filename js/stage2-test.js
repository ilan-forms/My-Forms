/* סימון גרסת בדיקה שלב 2 (ה-SW עצמו לא מוחלף בגרסת הבדיקה) */
(function(){
  function add(){
    if(document.getElementById("stage2Badge")) return;
    var b=document.createElement("div"); b.id="stage2Badge";
    b.style.cssText="position:fixed;top:8px;inset-inline-start:8px;z-index:9998;background:#7c2d12;color:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;box-shadow:0 4px 16px rgba(0,0,0,.3)";
    b.textContent="גרסת בדיקה – שלב 2";
    document.body.appendChild(b);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",add); else add();
})();
