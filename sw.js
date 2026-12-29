/* Service Worker – הטפסים שלי PWA (כולל עבודה בלי אינטרנט) */
// מטמון מפוצל: קוד (מתעדכן לפי תוכן, tools/sw-version.mjs) וספריות/PDF (קבוע).
// עדכון קוד קטן מוריד רק את הקוד, לא שוב כ־10MB של ספריות.
const CACHE = "mmale-tfasim-14fec15c1a";
const LIB_CACHE = "mmale-tfasim-lib-v2";
const PRECACHE = [
  "./index.html",
  "./index.handlers.js",
  "./index.inline1.js",
  "./index.inline2.js",
  "./index.inline3.js",
  "./index.inline4.js",
  "./app.css",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png",
  "./favicon-32.png",
  "./favicon-16.png",
  "./logo.png",
  "./shortcut-in.png",
  "./shortcut-out.png",
  "./shortcut-consent.png",
  // הקוד של האפליקציה
  "./js/vault.js",
  "./js/dialogs.js",
  "./js/templates.js",
  "./js/main.js",
  "./js/clock.js",
  "./js/hadracha.js",
  "./js/rikuz.js",
  "./js/preview.js",
  "./js/manager-sign.js",
  "./js/docsign.js",
  "./js/students.js",
  "./js/ux.js",
  "./js/versions.js",
  "./js/design.js",
  // הדפים המשניים
  "./sign.html",
  "./consent/index.html",
  "./consent/index.inline1.js",
  "./surveys/admin.html",
  "./surveys/admin.inline1.js",
  "./surveys/admin.inline2.js",
  "./surveys/index.html",
  "./surveys/index.inline1.js",
  "./surveys/config.js",
  "./surveys/parser.js",
  "./surveys/render.js",
  "./surveys/hebdate.js",
  "./surveys/survey.css"
];
// הספריות נשמרות בתוך האתר עצמו (lib/) ולא נטענות מ-CDN – כדי שאף שרת חיצוני לא יוכל להחליף אותן.
// כולן נשמרות מראש, כך שגם הפקת Word/Excel/PDF וחתימה עובדות בפעם הראשונה בלי אינטרנט.
const LIBS = [
  "./outside_work_form.pdf",
  "./stu_n8.pdf",
  "./stu_n612.pdf",
  "./lib/supabase.min.js",
  "./lib/591.supabase.js",
  "./lib/jszip.min.js",
  "./lib/xlsx.full.min.js",
  "./lib/xlsx-style.min.js",
  "./lib/jspdf.umd.min.js",
  "./lib/pdf.min.mjs",
  "./lib/pdf.worker.min.mjs",
  "./lib/wasm/jbig2.wasm",
  "./lib/wasm/openjpeg.wasm",
  "./lib/wasm/qcms_bg.wasm",
  "./lib/wasm/jbig2_nowasm_fallback.js",
  "./lib/wasm/openjpeg_nowasm_fallback.js",
  "./lib/pdf-lib.min.js",
  "./lib/hebcal.min.js",
  "./lib/docx.umd.js",
  "./lib/exceljs.min.js",
  "./lib/html2canvas.min.js",
  "./lib/mammoth.browser.min.js"
];
// שרתים שמותר לשמור מהם עותק (ספריות וגופנים). Supabase ו-Google API לא נשמרים לעולם.
const CDN = /^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com)$/;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), lc = await caches.open(LIB_CACHE);
    const failed = [];
    await Promise.all(PRECACHE.map((u) => c.add(u).catch(() => failed.push(u))));
    // ספריות ו־PDF: רק מה שחסר — בעדכון קוד הן כבר במטמון ולא יורדות שוב
    await Promise.all(LIBS.map(async (u) => { if (!(await lc.match(u))) await lc.add(u).catch(() => failed.push(u)); }));
    if (failed.length) console.warn("precache failed:", failed.join(", "));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("mmale-tfasim-") && k !== CACHE && k !== LIB_CACHE).map((k) => caches.delete(k))))   // רק מטמוני האפליקציה הזו – לא של אפליקציות שכנות באותו origin
      .then(() => self.clients.claim())
  );
});

const isTestFile = (url) => /test/i.test(url.pathname);   // קבצי גרסת בדיקה לא נשמרים במטמון
const isLib = (url) => /\/(lib\/.+|[^/]+\.pdf)$/.test(url.pathname);
const put = (req, res) => { const url = new URL(req.url); if (res && (res.ok || res.type === "opaque") && !isTestFile(url)) { const c = res.clone(); caches.open(isLib(url) ? LIB_CACHE : CACHE).then((x) => x.put(req, c)); } return res; };
// מפתח שמירה לדף: רק שורש האפליקציה נשמר כ-index.html הראשי; תיקיות אחרות (consent/) נשמרות בנפרד
const ROOT = new URL("./", self.location).pathname;
const pageKey = (url) => url.pathname === ROOT ? "./index.html" : url.origin + url.pathname + (/\/$/.test(url.pathname) ? "index.html" : "");
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // דף האפליקציה: קודם מהרשת (כדי לקבל גרסה חדשה מיד), ובלי חיבור – מהעותק השמור.
  // ignoreSearch: גם index.html?ck=in (קיצורי הדרך) נפתח בלי חיבור.
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const res = await Promise.race([fetch(req, { cache: "no-cache" }), timeout(4000)]);
        if (res && res.ok && !isTestFile(url)) {   // נשמר לפי שם הדף, בלי הפרמטרים (?ck=in); דף בדיקה לא נשמר
          const c = res.clone();
          caches.open(CACHE).then((x) => x.put(pageKey(url), c));
        }
        return res;
      } catch (_) {
        return (await caches.match(pageKey(url))) || (await caches.match(req, { ignoreSearch: true })) || (await caches.match("./index.html")) || (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }

  // קבצים של האתר עצמו (אייקונים, לוגו): מהעותק השמור, ומתעדכנים ברקע.
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((cached) => {   // ignoreSearch: render.js?v=4 נמצא במטמון גם בלי query
      const net = fetch(req).then((res) => put(req, res)).catch(() => cached);
      return cached || net;
    }));
    return;
  }

  // ספריות וגופנים מ-CDN: גרסאות קבועות, אז מהעותק השמור קודם.
  if (CDN.test(url.hostname)) {
    e.respondWith(caches.match(req).then((cached) => cached || fetch(req).then((res) => put(req, res))));
    return;
  }

  // כל השאר (Supabase, Google): רק מהרשת.
});

/* ---------- התראות בדחיפה (תשובה חדשה לשאלון) ---------- */
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "הטפסים שלי", {
    body: d.body || "", tag: d.tag || "my-forms", renotify: true, dir: "rtl", lang: "he",
    icon: "icon-192.png", badge: "icon-192.png", data: { url: d.url || "./" }
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if (c.url.split("#")[0] === url && "focus" in c) return c.focus(); }
    return clients.openWindow(url);
  })());
});
