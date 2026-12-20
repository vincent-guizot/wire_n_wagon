# Wire & Wagon — Frontend Web Client Documentation

Dokumentasi teknis antarmuka web client **`applications/ui`** untuk **Wire & Wagon** (Contract Kit `Lighthouse 1.4.0`).

- **URL Lokal:** `http://localhost:5050`
- **API Target:** `VITE_API_URL=http://localhost:3550/api`

---

## 🛠️ Tech Stack

- **Framework:** React 18 + Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite` & `@import "tailwindcss";`) + tema perkamen telegraf era 1900-an
- **Routing:** React Router DOM v6 (`createBrowserRouter` di `src/routes/`)
- **HTTP Client:** Axios tersentralisasi di `src/services/api.js` dengan interceptor Bearer token, refresh/401 handling, dan unwrap amplop 6-key Contract Kit
- **Ikonografi & Tipografi:** Lucide React, Cinzel, Newsreader, Courier Prime

---

## 📂 Struktur Folder

```text
applications/ui/
├── public/                 # Aset statis vintage (background, compass, logo)
├── src/
│   ├── app/                # Root App.jsx & AuthContext
│   ├── components/         # Navbar, ProtectedRoute, StatusBadge, ProgressStepper
│   ├── constants/          # Roles, order statuses, route types, demo quick-fill accounts
│   ├── helpers/            # Formatters (currency, date)
│   ├── hooks/              # Custom hooks (useAuth)
│   ├── pages/              # Login, Register, Public Tracking, Unauthorized & 6 Role Dashboards
│   ├── routes/             # createBrowserRouter & role-protected layouts
│   ├── services/           # api.js (Axios + 6-key unwrap) & domain service modules
│   ├── styles/             # Design tokens & custom styling
│   ├── index.css           # Tailwind CSS v4 entry
│   └── main.jsx            # Entry point React DOM
├── tests/                  # Contract & helper verification tests
├── .env.example            # Template env frontend (tanpa secret / AI API key)
└── package.json
```

---

## ⚙️ Variabel Lingkungan (`.env.example`)

```env
VITE_APP_NAME=Wire & Wagon
VITE_APP_ENV=development
VITE_API_URL=http://localhost:3550/api
VITE_AI_ENABLED=false
```

---

## 🔑 Akun Quick-Access (Password: `123`)

Halaman Login menyediakan quick-fill untuk seluruh peran aktif:
- `vincent@owner.com` (`owner`), `admin@mail.com` (`admin`), `tests@mail.com` (`admin`), `dino@mail.com` (`client`), `dina@mail.com` (`courier`), `manager@mail.com` (`manager`), `supervisor@mail.com` (`supervisor`).

---

## 💻 Perintah CLI

```bash
npm install
npm run dev          # http://localhost:5050
npm run lint         # Verifikasi sintaks source
npm test             # Menjalankan UI tests
npm run build        # Production bundle Vite
```
