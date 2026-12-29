/* ================= גיבוי מוצפן: ייצוא וייבוא של הנתונים המקומיים =================
   הקובץ מוצפן בסיסמה שהמשתמש בוחר (AES-GCM, מפתח מ-PBKDF2 600,000 סבבים, מלח אקראי).
   נכנסים: כל מפתחות האפליקציה מה-localStorage (אותה רשימה כמו ניקוי יציאה, SECV.OWN),
   כולל הכספת כפי שהיא (sec_vault), טיוטות, הגדרות, שעון מקומי, וטיוטת חתימה על מסמך (IndexedDB).
   לא נכנסים: סשן Supabase, מפתחות אפליקציות שכנות, טוקן Drive (sessionStorage), מונה ניסיונות נעילה.
   כשהכספת נעולה האפליקציה לא נטענת בכלל, ולכן אי אפשר לייצא בלי לפתוח קודם.
   פרטי תלמיד מוועדה לא נשמרים במכשיר ממילא ("אפס שמירה"), ולכן אינם בגיבוי. */
var BACKUP = (function(){
  "use strict";
  var ITER = 600000, MAGIC = "my-forms-backup";
  var enc = new TextEncoder(), dec = new TextDecoder();
  function b64(u8){ u8 = new Uint8Array(u8); var s = ""; for(var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s){ var b = atob(s), u = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function rnd(n){ return crypto.getRandomValues(new Uint8Array(n)); }
  async function keyFrom(pass, salt, iter){
    var base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  function status(t, err){ var el = document.getElementById("bkStatus"); if(el){ el.textContent = t || ""; el.className = "status" + (err ? " err" : t ? " ok" : ""); } }

  /* ---------- טיוטת חתימה על מסמך (IndexedDB ds_draft) ---------- */
  function idbOpen(){ return new Promise(function(res, rej){ var r = indexedDB.open("ds_draft", 1); r.onupgradeneeded = function(){ r.result.createObjectStore("d"); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }); }
  function ser(v){ return JSON.stringify(v, function(k, x){ if(x instanceof ArrayBuffer || ArrayBuffer.isView(x)) return { __ab: b64(new Uint8Array(x.buffer ? x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength) : x)) }; return x; }); }
  function deser(s){ return JSON.parse(s, function(k, v){ return v && v.__ab ? unb64(v.__ab).buffer : v; }); }
  async function readDs(){
    try{
      var db = await idbOpen();
      var val = await new Promise(function(res){ var q = db.transaction("d").objectStore("d").get("cur"); q.onsuccess = function(){ res(q.result || null); }; q.onerror = function(){ res(null); }; });
      db.close();
      return val ? ser(val) : null;
    }catch(_){ return null; }
  }
  async function writeDs(s){
    var db = await idbOpen();
    await new Promise(function(res, rej){ var tx = db.transaction("d", "readwrite"), st = tx.objectStore("d");
      if(s) st.put(deser(s), "cur"); else st.delete("cur");
      tx.oncomplete = res; tx.onerror = function(){ rej(tx.error); }; });
    db.close();
  }

  /* ---------- איסוף הנתונים ---------- */
  async function collect(){
    if(window.SECV && SECV.active && SECV.flush) await SECV.flush();   // הכספת מעודכנת לפני ההעתקה
    var own = (window.SECV && SECV.OWN) || /^(att_|ck_|hd_|rk_|ds_|sec_|stu_|fav_|sg_|survey_|shpach_|my_forms$|ui_prefs$|dash_open$|maanak_|hofesh_|absence_|outside_|custom_|ab_attach$|drv_|ckFmt$|work_|gefen_)/;
    var ls = {}, keys = [];
    for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(k && own.test(k) && k !== "sec_fails") keys.push(k); }
    keys.forEach(function(k){ var v = null; try{ v = localStorage.getItem(k); }catch(_){} if(v != null) ls[k] = v; });
    /* כשהכספת פתוחה, המפתחות הרגישים חיים בזיכרון ולא ב-localStorage;
       הם כבר בתוך sec_vault המוצפן, אבל שומרים גם עותק גלוי בתוך קובץ הגיבוי המוצפן,
       כדי ששחזור למכשיר בלי אותה כספת עדיין יחזיר את הנתונים. */
    var sens = {};
    if(window.SECV && SECV.active && SECV.sensKeys) SECV.sensKeys.forEach(function(k){ var v = null; try{ v = localStorage.getItem(k); }catch(_){} if(v != null) sens[k] = v; });
    return { v: 1, created: new Date().toISOString(), ls: ls, sens: sens, ds: await readDs() };
  }

  async function exportFile(pass){
    var payload = await collect();
    var salt = rnd(16), iv = rnd(12);
    var key = await keyFrom(pass, salt, ITER);
    var ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, enc.encode(JSON.stringify(payload)));
    var file = { magic: MAGIC, v: 1, created: payload.created,
      kdf: { name: "PBKDF2", hash: "SHA-256", iterations: ITER, salt: b64(salt) },
      cipher: { name: "AES-GCM", iv: b64(iv) }, ct: b64(ct) };
    var d = new Date(), pad = function(n){ return String(n).padStart(2, "0"); };
    var name = "my-forms-backup-" + d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + ".mfbak";
    var blob = new Blob([JSON.stringify(file)], { type: "application/octet-stream" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return name;
  }

  /* ---------- פענוח ושחזור ---------- */
  async function decryptFile(text, pass){
    var f;
    try{ f = JSON.parse(text); }catch(_){ throw new Error("הקובץ אינו קובץ גיבוי תקין."); }
    if(!f || f.magic !== MAGIC || !f.kdf || !f.cipher || !f.ct) throw new Error("הקובץ אינו קובץ גיבוי של \"הטפסים שלי\".");
    var iter = +f.kdf.iterations;
    if(!(iter >= 100000 && iter <= 5000000)) throw new Error("הקובץ פגום או מגרסה לא מוכרת.");
    var key = await keyFrom(pass, unb64(f.kdf.salt), iter);
    var plain;
    try{ plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(f.cipher.iv) }, key, unb64(f.ct)); }
    catch(_){ throw new Error("הסיסמה שגויה, או שהקובץ פגום. לא שונה דבר."); }
    var payload;
    try{ payload = JSON.parse(dec.decode(plain)); }catch(_){ throw new Error("הקובץ פגום. לא שונה דבר."); }
    if(!payload || payload.v !== 1 || !payload.ls || typeof payload.ls !== "object") throw new Error("הקובץ פגום או מגרסה לא מוכרת. לא שונה דבר.");
    return payload;
  }

  async function restore(payload){
    var own = (window.SECV && SECV.OWN) || /^(att_|ck_|hd_|rk_|ds_|sec_|stu_|fav_|sg_|survey_|shpach_|my_forms$|ui_prefs$|dash_open$|maanak_|hofesh_|absence_|outside_|custom_|ab_attach$|drv_|ckFmt$|work_|gefen_)/;
    var hasVault = !!payload.ls.sec_vault;
    /* מחיקת כל מפתחות האפליקציה הקיימים, בלי לגעת בשכנות ובסשן */
    var ks = [];
    for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(k && own.test(k)) ks.push(k); }
    ks.forEach(function(k){ try{ localStorage.removeItem(k); }catch(_){} });
    /* אם הכספת פעילה כרגע, removeItem על מפתח רגיש רק מוחק מהזיכרון;
       sec_vault עצמו נכתב ישירות, והטעינה מחדש תנעל לפי הכספת ששוחזרה (או בלי נעילה אם אין). */
    Object.keys(payload.ls).forEach(function(k){
      if(!own.test(k) || k === "sec_fails") return;
      if(hasVault && window.SECV && SECV.SENS && SECV.SENS.test(k)) return;   // הרגישים כבר בתוך הכספת ששוחזרה
      try{ localStorage.setItem(k, payload.ls[k]); }catch(_){}
    });
    if(!hasVault && payload.sens) Object.keys(payload.sens).forEach(function(k){
      if(window.SECV && SECV.SENS && SECV.SENS.test(k)) try{ localStorage.setItem(k, payload.sens[k]); }catch(_){}
    });
    try{ await writeDs(payload.ds || null); }catch(_){}
  }

  /* ---------- דיאלוג סיסמה ---------- */
  function askPass(o){
    return new Promise(function(res){
      var d = document.createElement("dialog"); d.className = "ck-dlg ask-dlg";
      d.innerHTML = '<form method="dialog"><p class="ask-msg"></p>' +
        '<label class="f">סיסמת גיבוי<input type="password" id="bkP1" autocomplete="' + (o.twice ? "new-password" : "current-password") + '" dir="ltr"></label>' +
        (o.twice ? '<label class="f">שוב, לאימות<input type="password" id="bkP2" autocomplete="new-password" dir="ltr"></label>' : "") +
        '<div class="status err" id="bkErr" role="alert"></div>' +
        '<div class="bar"><button value="ok" class="primary">' + o.ok + '</button><button value="cancel">ביטול</button></div></form>';
      d.querySelector(".ask-msg").textContent = o.msg;
      document.body.appendChild(d);
      var done = false;
      d.querySelector('[value="ok"]').addEventListener("click", function(e){
        var p1 = d.querySelector("#bkP1").value, err = d.querySelector("#bkErr");
        if(o.twice && p1.length < 8){ e.preventDefault(); err.textContent = "הסיסמה צריכה להיות באורך 8 תווים לפחות."; return; }
        if(o.twice && p1 !== d.querySelector("#bkP2").value){ e.preventDefault(); err.textContent = "הסיסמאות אינן זהות."; return; }
        if(!p1){ e.preventDefault(); err.textContent = "יש להזין סיסמה."; return; }
        done = true; d.close(); res(p1); d.remove();
      });
      d.addEventListener("close", function(){ if(!done){ res(null); d.remove(); } });
      d.showModal(); d.querySelector("#bkP1").focus();
    });
  }

  /* ---------- ממשק ---------- */
  function init(){
    var card = document.getElementById("secCard"); if(!card || document.getElementById("bkExport")) return;
    var box = document.createElement("div"); box.className = "sec-backup";
    box.innerHTML =
      '<p class="hint" style="margin:10px 0 6px"><b>גיבוי מוצפן</b><br>' +
      'קובץ אחד עם כל הנתונים שבמכשיר: פרטים, חתימה, טיוטות, שעון והגדרות, מוצפן בסיסמה שתבחר. ' +
      'שמור אותו במקום בטוח. בלי הסיסמה אי אפשר לשחזר.</p>' +
      '<div class="bar"><button type="button" id="bkExport">⬇️ ייצוא גיבוי</button>' +
      '<label class="filebtn">⬆️ ייבוא גיבוי<input type="file" id="bkImport" accept=".mfbak,application/octet-stream" hidden></label></div>' +
      '<div class="status" role="status" aria-live="polite" id="bkStatus"></div>';
    var wipe = card.querySelector(".sec-wipe");
    if(wipe) card.insertBefore(box, wipe); else card.appendChild(box);

    document.getElementById("bkExport").addEventListener("click", async function(){
      var pass = await askPass({ twice: true, ok: "ייצוא",
        msg: "בחר סיסמה לגיבוי. היא לא נשמרת באפליקציה, ובלעדיה אי אפשר לשחזר את הקובץ." });
      if(!pass) return;
      status("מצפין ומכין את הקובץ…");
      try{ var name = await exportFile(pass); status("הגיבוי הורד: " + name + ". שמור אותו במקום בטוח, עם הסיסמה בנפרד."); }
      catch(e){ status("הייצוא נכשל: " + (e && e.message || e), true); }
    });

    document.getElementById("bkImport").addEventListener("change", async function(ev){
      var file = ev.target.files && ev.target.files[0]; ev.target.value = "";
      if(!file) return;
      var text;
      try{ text = await file.text(); }catch(_){ status("אי אפשר לקרוא את הקובץ.", true); return; }
      var pass = await askPass({ twice: false, ok: "בדיקת הקובץ",
        msg: "הזן את סיסמת הגיבוי של הקובץ שנבחר." });
      if(!pass) return;
      status("מפענח את הקובץ…");
      var payload;
      try{ payload = await decryptFile(text, pass); }
      catch(e){ status(e.message, true); return; }
      var when = payload.created ? new Date(payload.created).toLocaleDateString("he-IL") : "";
      var ok = await askConfirm(
        "לשחזר את הגיבוי" + (when ? " מ-" + when : "") + "? השחזור דורס את כל הנתונים המקומיים הקיימים במכשיר הזה: פרטים, חתימה, טיוטות, שעון והגדרות. מה שבענן לא משתנה.",
        { ok: "שחזור ודריסה" });
      if(!ok){ status("השחזור בוטל. לא שונה דבר."); return; }
      status("משחזר…");
      try{ await restore(payload); }
      catch(e){ status("השחזור נכשל באמצע: " + (e && e.message || e), true); return; }
      status("השחזור הושלם. האפליקציה נטענת מחדש…");
      setTimeout(function(){ location.reload(); }, 600);
    });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  return { exportFile: exportFile, decryptFile: decryptFile, restore: restore, collect: collect };
})();
