# CLAUDE.md – הנחיות קבועות לסוכן

## על הפרויקט
"תגובה מהירה" – משחק רפלקסים בדפדפן עם לוח מובילים ב-Firebase. הדרישות המלאות ב-`PRD.md`.

## מבנה
- `public/index.html` – כל המסכים (פתיחה, משחק, סיום, לוח מובילים) כ-`<section class="screen">`.
- `public/app.js` – לוגיקת משחק + Firebase (Auth אנונימי, Firestore). ES module.
- `public/style.css` – עיצוב, משתני צבע ב-`:root`.
- `public/firebase-config.js` – config של פרויקט ה-Firebase.
- `firestore.rules` – כללי האבטחה. `firebase.json` – Hosting מתיקיית `public`.

## כללים
- HTML/CSS/JS רגיל בלבד. בלי frameworks, בלי npm, בלי שלב build.
- ממשק בעברית, `dir="rtl"`. כל טקסט חדש למשתמש – בעברית.
- חייב לעבוד במחשב ובנייד: Pointer Events, בדיקה ברוחב 375px.
- אין לאסוף מידע אישי מעבר לכינוי. לא להוסיף שדות מייל/שם/מיקום.
- להציג טקסט שמגיע מהמשתמש רק עם `textContent`, אף פעם לא `innerHTML`.
- כל שינוי במבנה המסמך ב-Firestore מחייב עדכון של `firestore.rules` ושל `PRD.md` באותו commit.
- `MAX_SCORE` ב-`app.js` חייב להתאים לגבול ב-`firestore.rules`.
- לשמור גרסת Firebase SDK מקובעת (כרגע 10.12.2).
- commits קטנים עם הודעה ברורה באנגלית.

## פרסום
- Hosting: אוטומטי בכל push ל-`main` דרך `.github/workflows/firebase-hosting.yml` (secret: `FIREBASE_SERVICE_ACCOUNT`). פרויקט: `reaction-game-45e0f`.
- `firestore.rules` לא מתפרסם אוטומטית: אחרי שינוי, להדביק ב-Firebase Console → Firestore → Rules → Publish.
