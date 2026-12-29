(async function () {
  const $ = (s) => document.querySelector(s);
  const R = window.SurveyRender;
  const id = new URLSearchParams(location.search).get("s");
  if (!id) { location.replace("admin.html"); return; }
  const showErr = (msg) => { $("#loading").hidden = true; $("#err").hidden = false; $("#err").textContent = msg; };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return showErr("הקישור לשאלון לא תקין.");

  const sb = supabase.createClient(SURVEY_CFG.url, SURVEY_CFG.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.from("survey_forms").select("id,title,definition").eq("id", id).maybeSingle();
  if (error) return showErr("לא הצלחנו לטעון את השאלון. בדקו את החיבור לאינטרנט ונסו שוב.");
  if (!data) return showErr("השאלון הזה כבר לא פתוח למילוי.");

  const def = Object.assign({ title: data.title }, data.definition || {});
  document.title = def.title;
  const form = $("#survey");
  R.renderSurvey(form, def);
  const draftKey = "survey_draft_" + id;
  const DRAFT_MAX = 60 * 864e5;   // טיוטת מילוי שלא נגעו בה 60 יום נמחקת
  try { let d = JSON.parse(localStorage.getItem(draftKey) || "null");
    if (d && !d.at) { d.at = Date.now(); localStorage.setItem(draftKey, JSON.stringify(d)); }   // טיוטה ישנה בלי חותמת – מתחילים לספור מהיום
    if (d && Date.now() - d.at > DRAFT_MAX) { localStorage.removeItem(draftKey); d = null; }
    if (d) { R.fill(form, def, d.answers); if (d.name && $("#respName")) $("#respName").value = d.name; } } catch (e) {}

  // שם הממלא נזכר מהמילוי הקודם (למשל מי שממלא כמה פעמים ברצף)
  try { const nm = localStorage.getItem("survey_name_" + id); if (nm && $("#respName") && !$("#respName").value) $("#respName").value = nm; } catch (e) {}
  // שאלות שסומנו remember (למשל תאריך הלידה של הממלא) – ממולאות מראש במילוי הבא
  try { const keep = JSON.parse(localStorage.getItem("survey_keep_" + id) || "null"); if (keep && !localStorage.getItem(draftKey)) R.fill(form, def, keep); } catch (e) {}
  $("#loading").hidden = true; form.hidden = false; $("#foot").hidden = false; $("#bar").hidden = false;
  const upd = () => {
    const ans = R.collect(form, def);
    const pct = Math.round(R.progress(def, ans) * 100);
    $("#progFill").style.width = pct + "%"; $("#progBar").setAttribute("aria-valuenow", pct);
    try { localStorage.setItem(draftKey, JSON.stringify({ answers: ans, name: $("#respName") ? $("#respName").value : "", at: Date.now() })); } catch (e) {}
  };
  form.addEventListener("input", upd); form.addEventListener("change", upd); upd();

  $("#send").onclick = async () => {
    const ans = R.collect(form, def);
    const nameEl = $("#respName"); const name = nameEl ? nameEl.value.trim() : "";
    let bad = R.validate(form, def, ans);
    if (nameEl) { const nb = def.nameMode === "required" && !name; const box = nameEl.closest(".q"); box.classList.toggle("bad", nb); box.querySelector(".q-err").hidden = !nb; if (nb && !bad) bad = box; }
    if (bad) { bad.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!R.allQuestions(def).some((q) => !R.isEmpty(ans[q.id]))) { showAlert("עוד לא ענית על אף שאלה."); return; }
    const b = $("#send"); b.disabled = true; b.textContent = "שולח…";
    const { error } = await sb.from("survey_responses").insert({ survey_id: id, respondent_name: name || null, answers: ans });
    if (error) { b.disabled = false; b.textContent = "שליחת השאלון"; showAlert("השליחה לא הצליחה. התשובות שמורות במכשיר — בדקו את החיבור ונסו שוב."); return; }
    try { localStorage.removeItem(draftKey); if (name) localStorage.setItem("survey_name_" + id, name);
      const keep = {}; R.allQuestions(def).filter((q) => q.remember).forEach((q) => { if (ans[q.id] != null) keep[q.id] = ans[q.id]; });
      if (Object.keys(keep).length) localStorage.setItem("survey_keep_" + id, JSON.stringify(keep)); } catch (e) {}
    if (def.doneText) $("#done p").textContent = def.doneText;
    if (def.againText) $("#again").textContent = def.againText;
    form.hidden = true; $("#foot").hidden = true; $("#bar").hidden = true; $("#done").hidden = false; scrollTo(0, 0);
  };
  const FS = [1, 1.15, 1.3, 1.45]; let fsi = 0;
  try { fsi = Math.min(FS.length - 1, Math.max(0, +localStorage.getItem("survey_fs") || 0)); } catch (e) {}
  const applyFs = () => { document.querySelector("main").style.zoom = FS[fsi]; $("#fsDown").disabled = fsi === 0; $("#fsUp").disabled = fsi === FS.length - 1; try { localStorage.setItem("survey_fs", fsi); } catch (e) {} };
  $("#fsUp").onclick = () => { fsi = Math.min(FS.length - 1, fsi + 1); applyFs(); };
  $("#fsDown").onclick = () => { fsi = Math.max(0, fsi - 1); applyFs(); };
  applyFs();
  $("#again").onclick = () => { location.reload(); };
})();
