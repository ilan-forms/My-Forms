# ספריות מקומיות — גרסאות ותפקידים

כל הספריות נשמרות בתוך האתר (לא CDN) ונמצאות ב־precache של ה־service worker,
כך שהפקת Word/Excel/PDF וחתימה עובדות גם בלי אינטרנט. הן חיות במטמון קבוע
נפרד (`mmale-tfasim-lib-v1`) ולא יורדות שוב בעדכון קוד. עדכון ספרייה = החלפת
הקובץ כאן + העלאת מספר מטמון הספריות ב־`sw.js`.

| קובץ | גרסה (מהקובץ עצמו) | תפקיד |
|---|---|---|
| supabase.min.js | 2.45.4 | לקוח Supabase (ענן, חתימות, שאלונים) |
| 591.supabase.js | חלק מחבילת supabase | chunk של webpack — לא למחוק, supabase.min.js טוען אותו |
| jszip.min.js | 3.10.1 | קריאה/כתיבה של docx/xlsx (zip) |
| xlsx.full.min.js | SheetJS 0.18.5 | ייבוא Excel (נטען עצל, רק בייבוא) |
| xlsx-style.min.js | xlsx-js-style 1.2.0 (SheetJS 0.18.5) | ייצוא Excel מעוצב בשאלונים |
| exceljs.min.js | ExcelJS (בנייה 19-10-2023) | ייצוא Excel בדוחות |
| docx.umd.js | לא מצוינת בקובץ | יצירת Word בשאלונים |
| mammoth.browser.min.js | לא מצוינת בקובץ | קריאת docx בחתימה על מסמך |
| jspdf.umd.min.js | 2.5.1 (2022) | בניית PDF מצויר |
| pdf.min.js + pdf.worker.min.js | pdf.js 3.11.174 | רינדור PDF לתצוגה/חתימה |
| pdf-lib.min.js | לא מצוינת בקובץ | שכבת מילוי על PDF רשמי (ועדה, עבודת חוץ) |
| hebcal.min.js | @hebcal/core 6.17.2 | תאריך עברי בשאלונים |
| html2canvas.min.js | 1.4.1 | צילום HTML ל־PDF בהדרכה/ריכוז |

הערות תחזוקה:
- שלוש ספריות Excel ושתי ספריות docx — לא מאחדים בכוח; כל אחת למסלול אחר
  (ייבוא / ייצוא מעוצב / דוחות; יצירה / קריאה). בדיקה עתידית: אם ExcelJS
  יכול להחליף את xlsx-style בשאלונים, חיסכון של כ־425KB.
- עדכון pdf.js/SheetJS לא בוצע בשלב 5: דורש בדיקת רגרסיה מלאה של חתימה
  וייבוא, ועדיף כצעד נפרד עם בדיקת מכשיר.
