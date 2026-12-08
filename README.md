# ⚡ תגובה מהירה

משחק רפלקסים לדפדפן: עיגולים מופיעים במקומות אקראיים – לחצו עליהם כמה שיותר מהר במשך 30 שניות. ככל שמהר יותר, יותר נקודות, ורצף של 5 פגיעות מכפיל את הניקוד. התוצאות נשמרות בלוח מובילים משותף.

🎮 **לשחק:** https://reaction-game-45e0f.web.app

## תכונות
- מסך פתיחה עם הוראות וכניסה עם כינוי בלבד
- הזדהות אנונימית ב-Firebase Authentication
- ניקוד לפי מהירות, רצפים וניקוד כפול
- לוח מובילים משותף (10 המובילים) ב-Cloud Firestore
- מותאם למחשב ולנייד, ממשק בעברית
- כללי אבטחה: כל שחקן כותב רק את המסמך שלו, רק שיפור שיא, ולידציה על כל שדה

## טכנולוגיה
HTML, CSS, JavaScript (בלי build) · Firebase Auth · Cloud Firestore · Firebase Hosting

## מבנה המאגר
| קובץ | תפקיד |
|---|---|
| `public/` | קובצי המשחק (`index.html`, `style.css`, `app.js`, `firebase-config.js`) |
| `firebase.json` | הגדרות Hosting ו-Firestore |
| `firestore.rules` | כללי אבטחה |
| `PRD.md` | מסמך התכנון |
| `CLAUDE.md` | הנחיות קבועות ל-Claude Code |

## הקמה ופרסום
הוראות מלאות ב-[SETUP.md](SETUP.md). בקצרה:
- Firebase: הפעלת Anonymous Auth, יצירת Firestore והדבקת `firestore.rules`.
- כל push ל-`main` מפרסם אוטומטית ל-Firebase Hosting דרך GitHub Actions (`.github/workflows/firebase-hosting.yml`), עם secret בשם `FIREBASE_SERVICE_ACCOUNT`.

## פרטיות
נשמרים רק: מזהה משתמש אנונימי, כינוי, ניקוד שיא וזמן עדכון. אין שם, מייל או כל מידע אישי אחר.
