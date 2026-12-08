# הקמה ופרסום – צעד אחר צעד

הכול בדפדפן, בלי התקנות. פרויקט Firebase: `reaction-game-45e0f`.

## 1. Firebase Console (console.firebase.google.com)
1. **Build → Authentication → Get started** → לשונית **Sign-in method** → **Anonymous** → Enable → **Save**.
2. **Build → Firestore Database → Create database** → אזור קרוב (למשל `me-west1`) → **Production mode** → Create.
3. ב-Firestore, לשונית **Rules**: הדביקו את כל התוכן של `firestore.rules` → **Publish**.

## 2. GitHub
1. **+ → New repository** → שם `reaction-game` → **Private** → בלי README → Create.
2. **uploading an existing file** → גררו את כל תוכן התיקייה (כולל `public`, `.github`, `.firebaserc`, `.gitignore`) → **Commit changes**.
   - אם `.github` לא עולה בגרירה: **Add file → Create new file**, שם הקובץ `.github/workflows/firebase-hosting.yml`, והדביקו את התוכן.
3. **Settings → Collaborators → Add people** → המשתמש של המרצה.

## 3. פרסום אוטומטי (GitHub Actions → Firebase Hosting)
1. console.cloud.google.com → בחרו את הפרויקט `reaction-game-45e0f` → **IAM & Admin → Service Accounts → Create service account**.
   - שם `github-deploy` → תפקידים: **Firebase Hosting Admin**, **API Keys Viewer** → Done.
2. לחצו על ה-service account → **Keys → Add key → Create new key → JSON** (יורד קובץ).
   ⚠️ לא להעלות אותו למאגר ולא לשתף אותו.
3. GitHub → **Settings → Secrets and variables → Actions → New repository secret**:
   Name `FIREBASE_SERVICE_ACCOUNT`, Value = כל התוכן של קובץ ה-JSON → Add secret. אחר כך מחקו את הקובץ מהמחשב.
4. לשונית **Actions** → **Deploy to Firebase Hosting** → **Run workflow** (או כל commit חדש ל-main).
5. כשהריצה ירוקה, המשחק זמין ב-<https://reaction-game-45e0f.web.app>.

## 4. בדיקה
- פתחו את הקישור במחשב ובטלפון. במסך הפתיחה צריך להופיע "מחובר ללוח המובילים ✓".
- שחקו פעמיים ובדקו שהתוצאה בלוח, ושניקוד נמוך יותר לא דורס את השיא.

## 5. Padlet
- **שם:** תגובה מהירה
- **תיאור:** משחק רפלקסים – לחצו על המטרות כמה שיותר מהר ב-30 שניות. רצף של 5 = ניקוד כפול. לוח מובילים משותף.
- **משחק:** https://reaction-game-45e0f.web.app
- **מאגר:** https://github.com/&lt;שם-המשתמש&gt;/reaction-game
