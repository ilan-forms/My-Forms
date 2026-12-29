# ספריות מקומיות — גרסאות ותפקידים

כל הספריות נשמרות בתוך האתר (לא CDN) ונמצאות ב־precache של ה־service worker,
כך שהפקת Word/Excel/PDF וחתימה עובדות גם בלי אינטרנט. הן חיות במטמון קבוע
נפרד (`mmale-tfasim-lib-v4`) ולא יורדות שוב בעדכון קוד. עדכון ספרייה = החלפת
הקובץ כאן + העלאת מספר מטמון הספריות ב־`sw.js`.

| קובץ | גרסה (מהקובץ עצמו) | תפקיד |
|---|---|---|
| supabase.min.js | 2.121.0 (npm @supabase/supabase-js, dist/umd, חתימת sha512 אומתה, 2026-12-29) | לקוח Supabase (ענן, חתימות, שאלונים) |
| jszip.min.js | 3.10.2 (npm, חתימת sha512 אומתה, 2026-12-29) | קריאה/כתיבה של docx/xlsx (zip) |
| xlsx.full.min.js | SheetJS 0.20.3 (cdn.sheetjs.com, 2026-12-29) | ייבוא Excel (נטען עצל, רק בייבוא) |
| xlsx-style.min.js | xlsx-js-style 1.2.0 (SheetJS 0.18.5; זהה בייט־בייט לחבילת npm הרשמית האחרונה, אומת 2026-12-29) | ייצוא Excel מעוצב בשאלונים |
| exceljs.min.js | ExcelJS 4.4.0 (זהה בייט־בייט לחבילת npm הרשמית האחרונה, אומת 2026-12-29) | ייצוא Excel בדוחות |
| docx.umd.js | docx 9.22.0 (npm, dist/index.iife.js, חתימת sha512 אומתה, 2026-12-29) | יצירת Word בשאלונים |
| mammoth.browser.min.js | mammoth 1.13.1 (npm, חתימת sha512 אומתה, 2026-12-29) | קריאת docx בחתימה על מסמך |
| jspdf.umd.min.js | 4.2.1 (npm, חתימת sha512 אומתה, 2026-12-29) | בניית PDF מדוח HTML (שעון/הדרכה/ריכוז) |
| pdf.min.mjs + pdf.worker.min.mjs + wasm/ | pdf.js 6.5.438 (pdfjs-dist מ־npm, חתימת sha512 אומתה, 2026-12-29) | רינדור PDF לתצוגה/חתימה; ESM, נטען דרך ensurePdfjs |
| pdf-lib.min.js | pdf-lib 1.17.1 (זהה בייט־בייט לחבילת npm הרשמית האחרונה, אומת 2026-12-29) | שכבת מילוי על PDF רשמי (ועדה, עבודת חוץ) |
| hebcal.min.js | @hebcal/core 6.17.2 | תאריך עברי בשאלונים |
| html2canvas.min.js | 1.4.1 (הגרסה האחרונה, אומת מול npm 2026-12-29) | צילום HTML ל־PDF בהדרכה/ריכוז |

הערות תחזוקה:
- שלוש ספריות Excel ושתי ספריות docx — לא מאחדים בכוח; כל אחת למסלול אחר
  (ייבוא / ייצוא מעוצב / דוחות; יצירה / קריאה). בדיקה עתידית: אם ExcelJS
  יכול להחליף את xlsx-style בשאלונים, חיסכון של כ־425KB.
- pdf.js ו־SheetJS עודכנו בסבב א׳ (2026-12-29): pdf.js 6.5.438 ממקור npm רשמי,
  SheetJS 0.20.3 מ־cdn.sheetjs.com (המקור הרשמי היחיד אחרי 0.18.5).
  xlsx-style עדיין מבוסס SheetJS 0.18.5 — זו הגרסה האחרונה של xlsx-js-style;
  החלפה ב־ExcelJS נשארת בדיקה עתידית.
- סבב ג׳ (2026-12-29): supabase-js 2.121.0 (UMD יחיד, בלי chunk 591),
  JSZip 3.10.2, docx 9.22.0, mammoth 1.13.1 — כולם מ־npm רשמי עם אימות sha512.
  exceljs/pdf-lib/xlsx-style אומתו זהים בייט־בייט לגרסה הרשמית האחרונה.
