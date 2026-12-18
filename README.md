# SMART MESS ATTENDANCE

A React + TypeScript + Vite frontend demo for a fingerprint-based hostel mess attendance system.

## Run on Windows

1. Extract this ZIP.
2. Open the extracted `smart-mess-attendance` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run:

```bash
npm install
npm run dev
```

5. Open the localhost URL printed in the terminal (usually http://localhost:5173).

## Demo login

The login screen is pre-filled. This is a frontend-only demo login: it does not authenticate against a real server.

## Included features

- Dashboard and attendance statistics
- Student management
- Simulated fingerprint attendance
- Meal schedule management
- Attendance records and CSV export
- Reports and analytics
- Admin profile settings
- Demo data persisted in browser localStorage

## Important limitations

- Fingerprint scanning is simulated; no physical scanner is connected.
- Data is stored in the current browser's localStorage, not in a cloud database.
- The demo login is not secure authentication.
- Connect Supabase and a trusted backend before using this with real student data.
- Do not store raw fingerprint images or biometric templates in localStorage.
