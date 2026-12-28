/* ציור שאלון למילוי + איסוף תשובות. משותף לדף המילוי ולתצוגה המקדימה בדף הניהול. */
(function (root) {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nl = (s) => esc(s).replace(/\n/g, "<br>");
  const selEsc = (s) => (window.CSS && CSS.escape) ? CSS.escape(String(s)) : String(s).replace(/["\\]/g, "\\$&");   // q.id מהגדרת שאלון מהענן – לא שובר selector

  function allQuestions(def) { return (def.sections || []).flatMap((s) => s.questions || []); }

  function qHtml(q) {
    const req = q.required ? '<span class="req" title="חובה">*</span>' : "";
    let body = "";
    if (q.type === "scale") {
      const min = +q.min || 1, max = +q.max || 5; let b = "";
      for (let v = min; v <= max; v++) b += `<label class="sc"><input type="radio" name="${esc(q.id)}" value="${v}"><span>${v}</span></label>`;
      body = `<div class="scale" role="radiogroup">${b}</div>` +
        (q.minLabel || q.maxLabel ? `<div class="scale-lbl"><span>${esc(q.minLabel || "")}</span><span>${esc(q.maxLabel || "")}</span></div>` : "");
    } else if (q.type === "choice" || q.type === "multi") {
      const t = q.type === "choice" ? "radio" : "checkbox";
      body = `<div class="opts">${(q.options || []).map((o) => `<label class="opt"><input type="${t}" name="${esc(q.id)}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("")}</div>`;
    } else if (q.type === "list") {
      const n = Math.max(1, Math.min(10, +q.count || 3)); let b = "";
      const ph = Array.isArray(q.placeholders) ? q.placeholders : [];
      for (let i = 1; i <= n; i++) b += `<div class="li"><span class="li-n">${i}</span><textarea rows="1" data-q="${esc(q.id)}" data-i="${i - 1}" placeholder="${esc(ph[i - 1] || "")}"></textarea></div>`;
      body = `<div class="list">${b}</div>`;
    } else if (q.type === "hdate") {
      body = hdateHtml(q);
    } else if (q.type === "short") {
      body = `<input type="text" class="short" data-q="${esc(q.id)}" placeholder="${esc(q.placeholder ?? "התשובה שלך")}">`;
    } else {
      body = `<textarea rows="4" data-q="${esc(q.id)}" placeholder="${esc(q.placeholder ?? "התשובה שלך")}"></textarea>`;
    }
    return `<div class="q${q.sub ? " sub" : ""}" data-qid="${esc(q.id)}" data-type="${esc(q.type)}">
      <div class="q-t">${q.num && !q.sub ? `<span class="q-n">${esc(q.num)}</span>` : ""}<span>${esc(q.text)}${req}</span></div>
      ${q.hint ? `<div class="q-h">${nl(q.hint)}</div>` : ""}
      ${body}
      <div class="q-err" hidden>זו שאלת חובה</div>
    </div>`;
  }

  /* תאריך (עברי או לועזי) → תאריך עברי + פרשת השבוע, מחושבים במכשיר (surveys/hebdate.js) */
  const HD = () => root.HebDate;
  function dayOpts(sel) { let o = '<option value="">יום</option>'; for (let i = 1; i <= 30; i++) o += `<option value="${i}"${+sel === i ? " selected" : ""}>${HD() ? HD().gem(i) : i}</option>`; return o; }
  function monthOpts(y, sel) { return '<option value="">חודש</option>' + (HD() ? HD().months(+y || 0) : []).map(([n, t]) => `<option value="${n}"${+sel === n ? " selected" : ""}>${t}</option>`).join(""); }
  function yearOpts(sel) { if (!HD()) return ""; const cur = HD().thisYear(); let o = '<option value="">שנה</option>'; for (let y = cur; y >= cur - 120; y--) o += `<option value="${y}"${+sel === y ? " selected" : ""}>${HD().yearLabel(y)}</option>`; return o; }
  function hdateHtml(q) {
    const n = esc(q.id);
    return `<div class="hd" data-par="${q.parasha === false ? 0 : 1}">
      <div class="hd-mode" role="radiogroup"><label><input type="radio" name="${n}__m" value="heb" checked><span>תאריך עברי</span></label><label><input type="radio" name="${n}__m" value="greg"><span>תאריך לועזי</span></label></div>
      <div class="hd-heb"><select data-hd="d" aria-label="יום">${dayOpts()}</select><select data-hd="m" aria-label="חודש">${monthOpts(0)}</select><select data-hd="y" aria-label="שנה">${yearOpts()}</select></div>
      <div class="hd-greg" hidden><input type="date" data-hd="greg" aria-label="תאריך לועזי"><label class="hd-night"><input type="checkbox" data-hd="night"><span>${esc(q.nightLabel || "אחרי השקיעה (התאריך העברי מתחלף בערב)")}</span></label></div>
      <div class="hd-out" aria-live="polite"></div></div>`;
  }
  function hdRead(box) {
    const g = (k) => box.querySelector(`[data-hd="${k}"]`), mode = (box.querySelector(".hd-mode input:checked") || {}).value || "heb";
    const v = mode === "greg" ? { mode, greg: g("greg").value, night: g("night").checked } : { mode, d: +g("d").value || null, m: +g("m").value || null, y: +g("y").value || null };
    const c = HD() ? HD().compute(v) : null;
    if (c && c.err) v.err = c.err; else if (c) Object.assign(v, c);
    return v;
  }
  function hdShow(box) {
    const mode = (box.querySelector(".hd-mode input:checked") || {}).value;
    box.querySelector(".hd-heb").hidden = mode === "greg"; box.querySelector(".hd-greg").hidden = mode !== "greg";
    const v = hdRead(box), out = box.querySelector(".hd-out"), withPar = box.dataset.par !== "0";
    out.className = "hd-out" + (v.err ? " err" : v.heb ? " ok" : "");
    out.innerHTML = v.err ? esc(v.err) : v.heb ? `<b>${esc(v.heb)}</b>${withPar ? ` · ${esc(v.parasha)}` : ""}${v.mode === "heb" ? ` <span class="muted">(${esc(v.gregTxt)})</span>` : ""}` : "";
  }
  function hdWire(el) {
    el.querySelectorAll(".hd").forEach((box) => {
      box.addEventListener("change", (e) => {
        if (e.target.dataset.hd === "y") { const m = box.querySelector('[data-hd="m"]'), cur = m.value; m.innerHTML = monthOpts(e.target.value, cur); if (cur && m.value !== cur) m.value = cur === "13" ? "12" : ""; }
        hdShow(box);
      });
      box.addEventListener("input", () => hdShow(box));
    });
  }

  function renderSurvey(el, def) {
    const nameMode = def.nameMode || "optional";
    let h = `<header class="s-head"><h1>${esc(def.title)}</h1>${def.subtitle ? `<div class="s-sub">${esc(def.subtitle)}</div>` : ""}</header>`;
    if (def.intro || def.introTitle) h += `<section class="card intro">${def.introTitle ? `<h2>${esc(def.introTitle)}</h2>` : ""}<p>${nl(def.intro)}</p></section>`;
    if (nameMode !== "none") h += `<section class="card"><div class="q" data-qid="__name"><div class="q-t"><span>${esc(def.nameLabel || "שם")}${nameMode === "required" ? '<span class="req">*</span>' : ' <small class="muted">(לא חובה)</small>'}</span></div>
      <input type="text" class="short" id="respName" maxlength="120" autocomplete="name" placeholder="אפשר להשאיר ריק"><div class="q-err" hidden>נא למלא שם</div></div></section>`;
    (def.sections || []).forEach((s) => {
      h += `<section class="card sec">${s.title ? `<h2>${esc(s.title)}</h2>` : ""}${s.desc ? `<p class="muted">${nl(s.desc)}</p>` : ""}${(s.questions || []).map(qHtml).join("")}</section>`;
    });
    if (def.outro) h += `<section class="card outro"><p>${nl(def.outro)}</p></section>`;
    el.innerHTML = h; hdWire(el);
    el.querySelectorAll("textarea").forEach((t) => { const fit = () => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }; t.addEventListener("input", fit); });
  }

  function collect(el, def) {
    const out = {};
    allQuestions(def).forEach((q) => {
      const box = el.querySelector(`.q[data-qid="${selEsc(q.id)}"]`); if (!box) return;
      if (q.type === "scale" || q.type === "choice") { const c = box.querySelector("input:checked"); out[q.id] = c ? (q.type === "scale" ? +c.value : c.value) : null; }
      else if (q.type === "multi") out[q.id] = [...box.querySelectorAll("input:checked")].map((c) => c.value);
      else if (q.type === "list") out[q.id] = [...box.querySelectorAll("textarea")].map((t) => t.value.trim());
      else if (q.type === "hdate") out[q.id] = hdRead(box.querySelector(".hd"));
      else { const f = box.querySelector("textarea,input"); out[q.id] = f ? f.value.trim() : ""; }
    });
    return out;
  }

  function fill(el, def, ans) {
    if (!ans) return;
    allQuestions(def).forEach((q) => {
      const box = el.querySelector(`.q[data-qid="${selEsc(q.id)}"]`); const v = ans[q.id]; if (!box || v == null) return;
      if (q.type === "scale" || q.type === "choice" || q.type === "multi") { const arr = Array.isArray(v) ? v.map(String) : [String(v)]; box.querySelectorAll("input").forEach((c) => { c.checked = arr.includes(c.value); }); }
      else if (q.type === "list") box.querySelectorAll("textarea").forEach((t, i) => { t.value = (v || [])[i] || ""; });
      else if (q.type === "hdate") { const hb = box.querySelector(".hd"), g = (k) => hb.querySelector(`[data-hd="${k}"]`);
        hb.querySelectorAll(".hd-mode input").forEach((r) => { r.checked = r.value === (v.mode || "heb"); });
        g("y").value = v.y || ""; g("m").innerHTML = monthOpts(v.y, v.m); g("d").value = v.d || ""; g("greg").value = v.greg || ""; g("night").checked = !!v.night; hdShow(hb); }
      else { const f = box.querySelector("textarea,input"); if (f) f.value = v; }
    });
    el.querySelectorAll("textarea").forEach((t) => t.dispatchEvent(new Event("input")));
  }

  const isEmpty = (v) => v == null || v === "" || (Array.isArray(v) ? !v.some((x) => x !== "" && x != null) : typeof v === "object" && !v.heb && !v.err);

  function validate(el, def, ans) {
    let first = null;
    allQuestions(def).forEach((q) => {
      const box = el.querySelector(`.q[data-qid="${selEsc(q.id)}"]`); if (!box) return;
      const v = ans[q.id], inv = !!(v && typeof v === "object" && v.err);
      const bad = inv || (q.required && isEmpty(v)); box.classList.toggle("bad", bad); const qe = box.querySelector(".q-err"); qe.hidden = !bad; qe.textContent = inv ? v.err : "זו שאלת חובה"; if (bad && !first) first = box;
    });
    return first;
  }

  function progress(def, ans) {
    const qs = allQuestions(def); if (!qs.length) return 0;
    return qs.filter((q) => !isEmpty(ans[q.id]) && !(ans[q.id] && ans[q.id].err)).length / qs.length;
  }

  const qLabel = (q) => q.sub ? `${q.num} (המשך)` : String(q.num || "");
  root.SurveyRender = { qLabel, renderSurvey, collect, fill, validate, progress, allQuestions, isEmpty, esc };
})(window);
