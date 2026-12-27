/* תאריך עברי ופרשת השבוע – עטיפה דקה ל-@hebcal/core (lib/hebcal.min.js), בלוח של ארץ ישראל.
   פרשת השבוע = הפרשה של השבת שבסוף השבוע (ראשון–שבת) שבו חל התאריך. */
(function (root) {
  const H = root.hebcal; if (!H) return;
  const LOC = "he-x-NoNikud";
  const tr = (s) => H.Locale.gettext(s, LOC) || s;
  const gem = (n) => H.gematriya(n);
  // סדר החודשים בשנה העברית (מספרי החודשים של hebcal: 1 = ניסן … 7 = תשרי, 12 = אדר / אדר א׳, 13 = אדר ב׳)
  function months(y) {
    const leap = y ? H.HDate.isLeapYear(y) : null;
    const adar = leap === true ? [[12, "אדר א׳"], [13, "אדר ב׳"]] : leap === false ? [[12, "אדר"]] : [[12, "אדר / אדר א׳"], [13, "אדר ב׳"]];
    return [[7, "תשרי"], [8, "חשוון"], [9, "כסלו"], [10, "טבת"], [11, "שבט"], ...adar, [1, "ניסן"], [2, "אייר"], [3, "סיוון"], [4, "תמוז"], [5, "אב"], [6, "אלול"]];
  }
  const thisYear = () => new H.HDate().getFullYear();
  const yearLabel = (y) => `${gem(y)} · ${new H.HDate(1, 1, y).greg().getFullYear()}`;   // השנה הלועזית שבה חל רוב השנה העברית (ניסן)
  function parasha(hd) {
    const sat = hd.onOrAfter(6), r = H.getSedra(sat.getFullYear(), true).lookup(sat);
    const name = r.parsha.map(tr).join("-");
    return r.chag ? name : "פרשת " + name;
  }
  /* v: {mode:"heb", d, m, y} או {mode:"greg", greg:"YYYY-MM-DD", night} → {heb, parasha, greg} או {err} */
  function compute(v) {
    if (!v) return null;
    let hd;
    if (v.mode === "greg") {
      if (!v.greg) return null;
      const [Y, M, D] = v.greg.split("-").map(Number); if (!Y || !M || !D) return { err: "התאריך לא תקין" };
      hd = new H.HDate(new Date(Y, M - 1, D)); if (v.night) hd = hd.next();
      if (new Date(Y, M - 1, D) > new Date()) return { err: "התאריך עוד לא הגיע" };
    } else {
      const d = +v.d, m = +v.m, y = +v.y; if (!d && !m && !y) return null;
      if (!d || !m || !y) return { err: "נא לבחור יום, חודש ושנה" };
      let mm = m; if (mm === 13 && !H.HDate.isLeapYear(y)) mm = 12;
      if (d > H.HDate.daysInMonth(mm, y)) return { err: `בחודש הזה בשנה זו יש רק ${gem(H.HDate.daysInMonth(mm, y))} ימים` };
      hd = new H.HDate(d, mm, y);
      if (hd.abs() > new H.HDate().abs()) return { err: "התאריך עוד לא הגיע" };
    }
    const g = hd.greg();
    return { hm: hd.getMonth(), hd: hd.getDate(), month: tr(hd.getMonthName()), heb: hd.renderGematriya(true), parasha: parasha(hd), gregTxt: `${g.getDate()}/${g.getMonth() + 1}/${g.getFullYear()}` };
  }
  /* מיון לפי סדר החודשים בשנה העברית (תשרי … אלול); אדר, אדר א׳ ואדר ב׳ – יחד, באמצע */
  const monthOrder = (m) => m >= 7 ? (m === 13 ? 5.5 : m - 7) : m + 6;
  root.HebDate = { compute, monthOrder, months, thisYear, yearLabel, gem };
})(typeof window !== "undefined" ? window : globalThis);
