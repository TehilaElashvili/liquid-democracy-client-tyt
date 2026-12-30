# דמוקרטיה נזילה: האתר של צוות tyt

אתר React עם Vite. חברי הצוות: Tehila Elashvili, Yanir Katanov, Tal Dalal.

הסבר מלא על המערכת, התרשימים, חשבונות ההדגמה וההרחבות נמצאים ב-[README של השרת](https://github.com/TehilaElashvili/liquid-democracy-server-tyt).

מבנה השרת והאתר מתואר ב-[מסמך הארכיטקטורה](ARCHITECTURE.md).

## הרצה

קודם מפעילים את השרת בכתובת `http://localhost:8080`. אחר כך, עם Node.js 22.12 ומעלה, בתיקייה הזאת:

```sh
npm ci
npm run dev
```

פותחים את http://localhost:5173. השרת מקבל בקשות רק מהכתובת הזאת.

## מה נמצא איפה

| קובץ | תפקיד |
| --- | --- |
| `src/App.jsx` | בודק אם המשתמש מחובר ובוחר מסך לפי הכתובת |
| `src/Login.jsx` | הרשמה והתחברות |
| `src/Proposals.jsx`, `src/NewProposal.jsx` | רשימת ההצעות, פרסום והפעלת סימולציה |
| `src/ProposalPage.jsx` | הלוח החי, הקול שלי ויומן האירועים |
| `src/useBoard.js` | החיבור החי לשרת (SSE) |
| `src/DelegatePage.jsx` | בחירה, החלפה וביטול של נציג |
| `src/server.js` | כתובת השרת והודעות השגיאה |

לכל הצבעה יש קישור קבוע, למשל `http://localhost:5173/#proposal/12`.
