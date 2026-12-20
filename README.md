# Wire & Wagon — 1900s Logistics & Expedition Management System

**Version:** 2.0.0  
**Contract Standard:** Contract Kit (`Lighthouse 1.4.0`)  
**Swagger API Spec:** `http://localhost:3550/api/docs` & `http://localhost:3550/api/docs.json`

Selamat datang di repositori resmi **Wire & Wagon**, sebuah sistem manajemen logistik, ekspedisi, dan pengiriman kargo full-stack bertema **Revolusi Industri Era 1900-an (Telegraph & Steam-Powered Freight)**.

Proyek ini menggunakan arsitektur monorepo terstandarisasi **Contract Kit (`Lighthouse 1.4.0`)** dengan 6-key response envelope (`success`, `message`, `data`, `meta`, `error`, `requestId`), header `X-Request-Id`, primary key UUID + kolom `snake_case`, PostgreSQL 17 lokal (`localhost:1000`) maupun **Neon PostgreSQL 17**, serta dokumentasi OpenAPI 3.0 lengkap.

---

## 🌐 Layanan Lokal (Localhost URLs)

| Layanan / Direktori | Localhost URL | Port | Tech Stack & Keterangan |
| :--- | :--- | :---: | :--- |
| **`applications/api`** | `http://localhost:3550` | `3550` | **RESTful API & ACC State Machine**<br>Express.js 4, Sequelize 6 (`sequelize-cli`), PostgreSQL 17 / Neon, UUID + `snake_case`, 6-Key Envelope, JWT Access + Refresh, Swagger (`/api/docs`, `/api/docs.json`) |
| **`applications/ui`** | `http://localhost:5050` | `5050` | **Vintage 1900s Web Client**<br>React 18, Vite 6, Tailwind CSS v4, React Router (`src/routes/`), Axios (`src/services/api.js`), Lucide React |
| **PostgreSQL 17 Lokal** | `localhost:1000` | `1000` | Database lokal (Docker mapping `1000:5432`, antar-container `db:5432`) atau **Neon PostgreSQL 17** |

---

## 🚂 Tentang Sistem & Alur "ACC"

**Wire & Wagon** mendigitalisasi proses operasional stasiun ekspedisi era 1900-an ke dalam web application modern:
- **Client (Saudagar):** Membuat pesanan kargo kawat, melacak nomor resi (`WW-1900-XXXXXX`), membatalkan pesanan `Pending`, dan mengirim bukti foto penerimaan barang (**ACC Client**).
- **Admin (Kasir Stasiun):** Memverifikasi pembayaran faktur (`Payment_Verified`), mencatat tiket kendala/komplain, serta memantau `/api/monitoring` & `/api/activities`.
- **Manager (Kepala Stasiun):** Mengalokasikan armada 1900-an & tarif (`Vehicle_Assigned`), memantau analitik treasury, serta melakukan **ACC Finalisasi Ekspedisi** (`Completed`).
- **Supervisor (Inspektur Lapangan):** Menugaskan kurir (`On_Delivery`), meninjau bukti foto Kurir & Klien secara berdampingan (*side-by-side*), lalu memberi **ACC Verifikasi Lapangan** (`Verified`) atau menolak ke `On_Delivery`.
- **Courier (Kurir Armada):** Menerima tugas pengiriman, mengunggah bukti foto serah terima, dan melakukan **ACC Kurir**.
- **Owner (Pemilik Ekspedisi):** Memantau treasury & observability penuh, mengelola armada kendaraan, dan mendaftarkan staf stasiun baru.

---

## 📁 Arsitektur Monorepo

```text
wire_n_wagon/
├── applications/
│   ├── api/                        # Backend REST API (Express 4 + Sequelize 6 + PG 17, Port 3550)
│   │   ├── config/config.cjs       # Konfigurasi PostgreSQL 17 (localhost:1000) & Neon auto-SSL
│   │   ├── migrations/             # Migrasi UUID + snake_case (users, vehicles, orders)
│   │   ├── models/                 # Model Sequelize & relasi asosiasi
│   │   ├── scripts/                # db-create.mjs (auto-skip Neon) & check-source.mjs
│   │   ├── seeders/                # Seeder idempoten (5 wajib + manager/supervisor + 5 armada)
│   │   ├── src/
│   │   │   ├── common/             # 6-key response envelope, pagination, error handler, X-Request-Id
│   │   │   ├── constants/          # ROLES, ORDER_STATUS, ROUTE_TYPES, ERROR_CODE_BY_STATUS
│   │   │   ├── database/           # Sequelize runtime loader
│   │   │   ├── docs/openapi.js     # Spesifikasi OpenAPI 3.0.3 lengkap (/api/docs & /api/docs.json)
│   │   │   ├── helpers/            # Bcryptjs, JWT access/refresh helpers
│   │   │   ├── modules/            # auth, users, vehicles, orders, acc
│   │   │   ├── observability/      # /health, /version, /public, /monitoring & /activities (admin)
│   │   │   ├── app.js              # Express app factory & middleware pipeline
│   │   │   └── server.js           # HTTP server bootstrap
│   │   ├── tests/                  # Node test runner + PostgreSQL E2E & OpenAPI schema tests
│   │   ├── .env.example            # Template env (PG localhost:1000, Neon, JWT, AI placeholders)
│   │   └── README.md
│   └── ui/                         # Frontend Web Client (React 18 + Vite 6 + Tailwind v4, Port 5050)
│       ├── public/                 # Aset statis vintage 1900-an
│       ├── src/
│       │   ├── app/                # Root App.jsx & AuthContext
│       │   ├── components/         # Navbar, ProtectedRoute, StatusBadge, ProgressStepper
│       │   ├── constants/          # Roles, order statuses, route types, demo credentials
│       │   ├── helpers/            # Formatters (currency, date)
│       │   ├── hooks/              # Custom hooks (useAuth)
│       │   ├── pages/              # Login, Register, Tracking, Unauthorized & 6 Role Dashboards
│       │   ├── routes/             # createBrowserRouter & role-protected layouts
│       │   ├── services/           # Centralized Axios client (api.js) + 6-key unwrap & domain services
│       │   └── styles/             # Tailwind CSS v4 & vintage design tokens
│       ├── tests/                  # Frontend contract & helper tests
│       ├── .env.example
│       └── README.md
├── docs/
│   └── README.md                   # RBAC, Skema Database UUID/snake_case, & Katalog 27 Endpoints
├── docker-compose.yml              # PostgreSQL 17 (1000:5432) + API (3550) + UI (5050)
├── package.json                    # Root npm script delegator
└── README.md
```

---

## 🔐 Default Seed Users (Password: `123`)

Seluruh akun di-seed secara idempoten melalui `npm run db:seed` dengan password **`123`** (di-hash `bcryptjs`):

| Email | Username | Role | Keterangan & Akses |
| :--- | :--- | :---: | :--- |
| **`vincent@owner.com`** | `vincent` | `owner` | Akun wajib — Pemilik Ekspedisi, armada, staf, & observability (`/monitoring`, `/activities`) |
| **`admin@mail.com`** | `admin` | `admin` | Akun wajib — Kasir stasiun, verifikasi bayar, tiket kendala, & observability |
| **`tests@mail.com`** | `tests` | `admin` | Akun wajib — QA / E2E Admin & observability |
| **`dino@mail.com`** | `dino` | `client` | Akun wajib — Saudagar / Pelanggan pembuat pesanan & ACC terima barang |
| **`dina@mail.com`** | `dina` | `courier` | Akun wajib — Kurir armada pengiriman & ACC serah terima barang |
| **`manager@mail.com`** | `manager` | `manager` | Akun domain — Kepala Stasiun (alokasi armada/tarif & ACC finalisasi tutup buku) |
| **`supervisor@mail.com`** | `supervisor` | `supervisor` | Akun domain — Inspektur Lapangan (assign kurir & audit foto Dual-ACC) |

---

## 🚀 Panduan Memulai Cepat (Getting Started)

### 1. Prasyarat
- **Node.js** v20+ (LTS) & **NPM** v9+
- **PostgreSQL 17** lokal pada **`localhost:1000`** (atau **Neon PostgreSQL 17** via `DATABASE_URL` & `DIRECT_URL`)

### 2. Konfigurasi Environment
```bash
cp applications/api/.env.example applications/api/.env
cp applications/ui/.env.example applications/ui/.env
```
> Default lokal menggunakan `postgresql://postgres:admin@localhost:1000/wire_n_wagon_dev`. Untuk **Neon PostgreSQL 17**, cukup isi `DATABASE_URL` (pooler) dan `DIRECT_URL` (unpooled) dengan `?sslmode=require` — SSL aktif otomatis dan `db:create` dilewati otomatis.

### 3. Instalasi & Setup Database (dari Root)
```bash
npm run install:all
npm run db:setup        # db:create + db:migrate + db:seed
# Perintah terpisah:
npm run db:create
npm run db:migrate
npm run db:seed
npm run db:reset        # rebuild & re-seed bersih (non-production)
```

### 4. Menjalankan Layanan
```bash
npm run dev:api         # http://localhost:3550 (Swagger: http://localhost:3550/api/docs)
npm run dev:ui          # http://localhost:5050
```

### 5. Pengujian, Lint, & Build
```bash
npm run lint            # Source & syntax verification (API + UI)
npm test                # PostgreSQL E2E API + UI contract tests
npm run build           # Production build verification
```

---

## 🔄 Alur State Machine "ACC"

1. **`Pending`** → Client membuat pesanan kargo baru.
2. **`Payment_Verified`** → Admin memverifikasi pembayaran faktur (`isPaid = true`).
3. **`Vehicle_Assigned`** → Manager memilih armada 1900-an & menetapkan tarif (`price`).
4. **`On_Delivery`** → Supervisor menugaskan kurir ke pesanan.
5. **`Waiting_Verification` (Dual-ACC Otomatis)** → Kurir (`isCourierAcc`) dan Client (`isClientAcc`) mengunggah bukti foto masing-masing; saat keduanya ACC, status otomatis berpindah ke `Waiting_Verification`.
6. **`Verified`** → Supervisor memeriksa foto berdampingan & memberi ACC verifikasi lapangan (atau menolak kembali ke `On_Delivery`).
7. **`Completed`** → Manager melakukan ACC finalisasi tutup buku.

---

## 📚 Dokumentasi Terkait
- [docs/README.md](docs/README.md): Matriks RBAC, skema tabel UUID/`snake_case`, diagram alur ACC, dan ringkasan 27 endpoints.
- [applications/api/README.md](applications/api/README.md): Panduan teknis backend API, environment variables, kontrak 6-key, dan CLI database.
- [applications/ui/README.md](applications/ui/README.md): Panduan teknis frontend React 18 + Vite 6 + Tailwind CSS v4.
