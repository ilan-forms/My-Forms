/* סימון גרסת בדיקה שלב 1 + כפתור בדיקת באנר (ה-SW עצמו לא מוחלף בגרסת הבדיקה) */
(function(){
  function add(){
    if(document.getElementById("stage1Badge")) return;
    var b=document.createElement("div"); b.id="stage1Badge";
    b.style.cssText="position:fixed;top:8px;inset-inline-start:8px;z-index:9998;display:flex;gap:8px;align-items:center;background:#7c2d12;color:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;box-shadow:0 4px 16px rgba(0,0,0,.3)";
    var t=document.createElement("span"); t.textContent="גרסת בדיקה – שלב 1";
    var btn=document.createElement("button"); btn.type="button"; btn.textContent="שלב 1"; btn.style.display="none";
    btn.style.cssText="font:inherit;font-size:12px;border:0;border-radius:999px;padding:4px 10px;background:#fff;color:#7c2d12;cursor:pointer;min-height:32px";
    btn.onclick=function(){ if(window.showUpdateBanner) window.showUpdateBanner(); };
    b.append(t,btn); document.body.appendChild(b);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",add); else add();
})();
