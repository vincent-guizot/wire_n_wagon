# Wire & Wagon — Dokumentasi Arsitektur & Spesifikasi API

Dokumentasi teknis resmi **Wire & Wagon v2.0.0** (Contract Kit `Lighthouse 1.4.0`).  
Spesifikasi interaktif lengkap (request body, parameter, 6-key response & error schema) tersedia langsung di:
- **Swagger UI:** `http://localhost:3550/api/docs`
- **OpenAPI 3.0.3 JSON:** `http://localhost:3550/api/docs.json`

---

## 1. Matriks Role-Based Access Control (RBAC)

| Fitur / Tindakan | `client` | `courier` | `admin` | `supervisor` | `manager` | `owner` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Tracking Waybill Publik (`/api/orders/track/:receiptNumber`)** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Buat Pesanan Kargo Baru** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Lihat Pesanan Sendiri / Ditugaskan** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Lihat Seluruh Pesanan Sistem** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Batalkan Pesanan (`Pending`)** | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Verifikasi Pembayaran & Catat Kendala** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Alokasi Armada & Tarif (`ACC Kendaraan`)** | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Penugasan Kurir Stasiun** | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| **Bukti Foto & ACC Kurir** | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Bukti Foto & ACC Klien** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Audit Foto Side-by-Side (`ACC` / `Reject` Lapangan)** | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| **ACC Finalisasi Ekspedisi (Tutup Buku)** | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Laporan Analitik Treasury** | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Manajemen Armada & Staf** | ❌ | ❌ | ❌ | ❌ | ✅ (staf) | ✅ |
| **Admin Observability (`/monitoring`, `/activities`)** | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ |

---

## 2. Skema Basis Data (PostgreSQL 17 — UUID & `snake_case`)

Database lokal berjalan di **`localhost:1000`** (Docker mapping `1000:5432`) dan mendukung penuh **Neon PostgreSQL 17**. Seluruh tabel menggunakan Primary Key `UUID` dan penamaan kolom `snake_case`, sementara payload JSON API menggunakan `camelCase`.

### A. Tabel `users`
`id (UUID PK)`, `username (UNIQUE)`, `email (UNIQUE)`, `password (bcryptjs)`, `role (ENUM: client|courier|admin|supervisor|manager|owner)`, `created_at`, `updated_at`.

### B. Tabel `vehicles`
`id (UUID PK)`, `name`, `type`, `capacity_kg`, `cost_per_km`, `is_available`, `created_at`, `updated_at`.

### C. Tabel `orders`
`id (UUID PK)`, `receipt_number (UNIQUE, WW-1900-XXXXXX)`, `client_id`, `courier_id`, `supervisor_id`, `manager_id`, `vehicle_id`, `origin`, `destination`, `route_type (in_city|inter_city)`, `item_name`, `weight_kg`, `price`, `is_paid`, `is_courier_acc`, `courier_proof_url`, `is_client_acc`, `client_proof_url`, `is_supervisor_acc`, `is_manager_final_acc`, `status`, `issue_notes`, `created_at`, `updated_at`.

---

## 3. Alur State Machine "ACC"

```mermaid
sequenceDiagram
    autonumber
    actor Client
    actor Admin
    actor Manager
    actor Supervisor
    actor Courier

    Client->>Admin: 1. Buat Order (Status: Pending)
    Admin->>Manager: 2. Verifikasi Pembayaran (Status: Payment_Verified)
    Manager->>Supervisor: 3. Pilih Armada & Tetapkan Tarif (Status: Vehicle_Assigned)
    Supervisor->>Courier: 4. Penugasan Kurir Stasiun (Status: On_Delivery)

    par Dual-ACC Verification
        Courier->>Supervisor: 5A. Bukti Foto & ACC Kurir (isCourierAcc = true)
    and
        Client->>Supervisor: 5B. Bukti Foto & ACC Klien (isClientAcc = true)
    end

    Note over Supervisor: Otomatis berubah ke Waiting_Verification saat keduanya ACC!

    Supervisor->>Manager: 6. Audit Foto Side-by-Side & ACC Lapangan (Status: Verified)
    Manager->>Client: 7. ACC Finalisasi Ekspedisi / Tutup Buku (Status: Completed)
```

---

## 4. Katalog 27 REST API Endpoints (6-Key Envelope)

Semua endpoint mengembalikan amplop `{ success, message, data, meta, error, requestId }` beserta header `X-Request-Id`.

- **Observability (5):** `GET /api/health`, `GET /api/version`, `GET /api/public`, `GET /api/monitoring` (owner/admin), `GET /api/activities` (owner/admin)
- **Auth (4):** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`
- **Users (3):** `GET /api/users`, `POST /api/users`, `GET /api/users/couriers`
- **Vehicles (4):** `GET /api/vehicles`, `POST /api/vehicles`, `PATCH /api/vehicles/:id`, `DELETE /api/vehicles/:id`
- **Orders (6):** `GET /api/orders/track/:receiptNumber` (publik), `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id/cancel`, `PATCH /api/orders/:id/verify-payment`, `PATCH /api/orders/:id/issue`, `PATCH /api/orders/:id/incident`
- **ACC & Analytics (7):** `PATCH /api/acc/manager/vehicle/:orderId`, `PATCH /api/acc/supervisor/assign/:orderId`, `PATCH /api/acc/courier/deliver/:orderId`, `PATCH /api/acc/client/receive/:orderId`, `PATCH /api/acc/supervisor/verify/:orderId`, `PATCH /api/acc/supervisor/reject/:orderId`, `PATCH /api/acc/manager/finalize/:orderId`, `GET /api/acc/analytics`
