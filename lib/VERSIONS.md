# ספריות מקומיות — גרסאות ותפקידים

כל הספריות נשמרות בתוך האתר (לא CDN) ונמצאות ב־precache של ה־service worker,
כך שהפקת Word/Excel/PDF וחתימה עובדות גם בלי אינטרנט. הן חיות במטמון קבוע
נפרד (`mmale-tfasim-lib-v3`) ולא יורדות שוב בעדכון קוד. עדכון ספרייה = החלפת
הקובץ כאן + העלאת מספר מטמון הספריות ב־`sw.js`.

| קובץ | גרסה (מהקובץ עצמו) | תפקיד |
|---|---|---|
| supabase.min.js | 2.45.4 | לקוח Supabase (ענן, חתימות, שאלונים) |
| 591.supabase.js | חלק מחבילת supabase | chunk של webpack — לא למחוק, supabase.min.js טוען אותו |
| jszip.min.js | 3.10.1 | קריאה/כתיבה של docx/xlsx (zip) |
| xlsx.full.min.js | SheetJS 0.20.3 (cdn.sheetjs.com, 2026-12-29) | ייבוא Excel (נטען עצל, רק בייבוא) |
| xlsx-style.min.js | xlsx-js-style 1.2.0 (SheetJS 0.18.5) | ייצוא Excel מעוצב בשאלונים |
| exceljs.min.js | ExcelJS (בנייה 19-10-2023) | ייצוא Excel בדוחות |
| docx.umd.js | לא מצוינת בקובץ | יצירת Word בשאלונים |
| mammoth.browser.min.js | לא מצוינת בקובץ | קריאת docx בחתימה על מסמך |
| jspdf.umd.min.js | 4.2.1 (npm, חתימת sha512 אומתה, 2026-12-29) | בניית PDF מדוח HTML (שעון/הדרכה/ריכוז) |
| pdf.min.mjs + pdf.worker.min.mjs + wasm/ | pdf.js 6.5.438 (pdfjs-dist מ־npm, חתימת sha512 אומתה, 2026-12-29) | רינדור PDF לתצוגה/חתימה; ESM, נטען דרך ensurePdfjs |
| pdf-lib.min.js | לא מצוינת בקובץ | שכבת מילוי על PDF רשמי (ועדה, עבודת חוץ) |
| hebcal.min.js | @hebcal/core 6.17.2 | תאריך עברי בשאלונים |
| html2canvas.min.js | 1.4.1 (הגרסה האחרונה, אומת מול npm 2026-12-29) | צילום HTML ל־PDF בהדרכה/ריכוז |

הערות תחזוקה:
- שלוש ספריות Excel ושתי ספריות docx — לא מאחדים בכוח; כל אחת למסלול אחר
  (ייבוא / ייצוא מעוצב / דוחות; יצירה / קריאה). בדיקה עתידית: אם ExcelJS
  יכול להחליף את xlsx-style בשאלונים, חיסכון של כ־425KB.
- pdf.js ו־SheetJS עודכנו בסבב א׳ (2026-12-29): pdf.js 6.5.438 ממקור npm רשמי,
  SheetJS 0.20.3 מ־cdn.sheetjs.com (המקור הרשמי היחיד אחרי 0.18.5).
  xlsx-style עדיין מבוסס SheetJS 0.18.5 — לעדכן/להחליף בסבב הבא.
