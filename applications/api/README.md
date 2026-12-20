# Wire & Wagon — API Backend Documentation

Dokumentasi teknis layanan backend RESTful API **`applications/api`** untuk **Wire & Wagon** (Contract Kit `Lighthouse 1.4.0`).

- **Base URL Lokal:** `http://localhost:3550/api`
- **Swagger UI:** `http://localhost:3550/api/docs`
- **OpenAPI JSON:** `http://localhost:3550/api/docs.json`
- **PostgreSQL 17 Lokal:** `localhost:1000` (atau **Neon PostgreSQL 17** via `DATABASE_URL` & `DIRECT_URL`)

---

## 🛠️ Tech Stack

- **Runtime:** Node.js v20+ (ESM `src/` + Sequelize CLI `.cjs`)
- **Framework:** Express.js v4
- **ORM & Database:** Sequelize v6 + `sequelize-cli` + PostgreSQL 17 (`pg`, `pg-hstore`)
- **Keamanan & Autentikasi:** JWT Access + Refresh token (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, role-based authorization (`owner`, `admin`, `manager`, `supervisor`, `courier`, `client`)
- **Dokumentasi API:** OpenAPI 3.0.3 + `swagger-ui-express` (seluruh 27 endpoint dilengkapi schema request body, query/path params, 6-key response envelope, dan error envelope)

---

## 📂 Struktur Folder

```text
applications/api/
├── config/
│   └── config.cjs              # Konfigurasi PostgreSQL 17 (localhost:1000) & auto-SSL Neon
├── migrations/
│   ├── 01-create-user.cjs      # Tabel users (UUID PK, snake_case)
│   ├── 02-create-vehicle.cjs   # Tabel vehicles (UUID PK, snake_case)
│   └── 03-create-order.cjs     # Tabel orders (UUID PK, FK users/vehicles, snake_case)
├── models/                     # Model Sequelize (underscored: true, camelCase JSON)
├── scripts/
│   ├── db-create.mjs           # Membuat database lokal (auto-skip pada *.neon.tech)
│   └── check-source.mjs        # Verifikasi sintaks seluruh source file
├── seeders/
│   └── 01-initial-seed.cjs     # Seeder idempoten 5 wajib + manager/supervisor + 5 armada
├── src/
│   ├── common/                 # 6-key envelope, pagination, error classes, X-Request-Id
│   ├── constants/              # ROLES, ORDER_STATUS, ROUTE_TYPES, ERROR_CODE_BY_STATUS
│   ├── database/               # Sequelize instance & model loader
│   ├── docs/openapi.js         # OpenAPI 3.0.3 builder (27 endpoints, 28+ schemas)
│   ├── helpers/                # Bcrypt & JWT helpers
│   ├── modules/                # auth, users, vehicles, orders, acc
│   ├── observability/          # /health, /version, /public, /monitoring, /activities
│   ├── app.js                  # Express app & Swagger mount (/api/docs, /api/docs.json)
│   └── server.js               # Entry point HTTP server
├── tests/
│   └── api.e2e.test.js         # PostgreSQL E2E & OpenAPI completeness suite
├── .env.example
└── package.json
```

---

## ⚙️ Variabel Lingkungan (`.env.example`)

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Mode runtime (`development`, `test`, `staging`, `production`) |
| `PORT` | `3550` | Port server HTTP Express |
| `CORS_ORIGIN` | `http://localhost:5050` | Origin frontend yang diizinkan (pisahkan koma untuk multi-origin) |
| `DATABASE_URL` | `postgresql://postgres:admin@localhost:1000/wire_n_wagon_dev` | Koneksi runtime PostgreSQL 17 (gunakan `-pooler` + `?sslmode=require` di Neon) |
| `DIRECT_URL` | `postgresql://postgres:admin@localhost:1000/wire_n_wagon_dev` | Koneksi langsung untuk CLI migrasi (unpooled di Neon) |
| `SKIP_DB_CREATE` | `false` | Otomatis dilewati bila `DATABASE_URL` mengarah ke `*.neon.tech` |
| `JWT_SECRET` | *(wajib diganti)* | Secret penandatangan Access Token |
| `JWT_REFRESH_SECRET` | *(opsional)* | Secret penandatangan Refresh Token |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Masa berlaku Access Token |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Masa berlaku Refresh Token |
| `AI_*` / `GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | *(kosong)* | Placeholder siap pakai untuk integrasi AI backend-only |

---

## 📦 Kontrak Respons 6-Key Envelope

Setiap respons sukses maupun error mengikuti amplop standar Contract Kit dengan header `X-Request-Id`:

```json
{
  "success": true,
  "message": "Request processed successfully",
  "data": {},
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 5,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  },
  "error": null,
  "requestId": "9c3f1f6a-8c2d-4c87-a088-58cb85a31099"
}
```

- Endpoint `DELETE` selalu mengembalikan HTTP **`200`** dengan `"data": null`.
- Endpoint error mengembalikan `"success": false`, `"data": null`, dan objek `"error": { "code", "details" }`.

---

## 💻 Perintah CLI

```bash
npm run db:create        # Buat database lokal di localhost:1000 (auto-skip Neon)
npm run db:migrate       # Jalankan migrasi Sequelize
npm run db:migrate:undo  # Batalkan migrasi terakhir
npm run db:seed          # Seed 7 akun (5 wajib + manager/supervisor, pwd: 123) & 5 armada
npm run db:seed:undo     # Hapus data seeder
npm run db:setup         # db:create + db:migrate + db:seed
npm run db:reset         # Drop/undo, migrate, dan seed ulang
npm run dev              # Jalankan dev server di http://localhost:3550
npm run lint             # Cek sintaks seluruh file source
npm test                 # Jalankan PostgreSQL E2E & OpenAPI schema tests
```
