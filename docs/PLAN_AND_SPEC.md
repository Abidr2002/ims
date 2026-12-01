# Technical Specification & Granular Task Plan
## Inventory Management System (Full-Stack TypeScript)

Dokumen ini merupakan panduan implementasi teknis (*System Design & Engineering Specification*) serta rencana pengerjaan (*Granular Execution Plan*) yang diturunkan langsung dari [PRD.md](file:///d:/Dokumen/Data_Pribadi/Belajar/ERP/docs/PRD.md).

---

## BAGIAN 1: TECHNICAL SPECIFICATION (SPEC)

### 1.1 Architecture & Stack Overview

```mermaid
flowchart TD
    subgraph Client["Frontend: client/ (React + TypeScript)"]
        UI[Tailwind CSS + Headless UI / Radix]
        Router[React Router v6]
        State[React Context / Zustand + TanStack Query]
        APIClient[Axios Client with Interceptor]
    end

    subgraph Server["Backend: server/ (Node.js + Express + TypeScript)"]
        Routes[Express Router]
        MW[Auth, RBAC, Validator & Rate Limiter Middleware]
        Controllers[HTTP Controllers]
        Services[Business Logic & Domain Services]
        PrismaClient[Prisma ORM Client]
    end

    subgraph Database["Database (PostgreSQL Lokal)"]
        PG[(PostgreSQL 14+)]
    end

    UI --> Router --> APIClient
    APIClient -- "REST API (Bearer Token / Cookie)" --> Routes
    Routes --> MW --> Controllers --> Services --> PrismaClient --> PG
```

| Layer | Pilihan Teknologi | Alasan / Standar Industri |
|---|---|---|
| **Language** | TypeScript (Strict mode di Frontend & Backend) | Menghilangkan runtime error tipe data, type-safe API contract, refactoring aman. |
| **Backend Runtime** | Node.js (LTS v20+) + Express.js | Arsitektur RESTful yang matang, mudah dipahami recruiter, fleksibel untuk layered architecture. |
| **ORM & DB Tooling** | Prisma ORM | Autogenerate types dari schema, declarative migrations, Prisma Studio untuk GUI data lokal. |
| **Database** | PostgreSQL Lokal (`localhost:5432`) | ACID compliant, kuat untuk row-level locking (`SELECT ... FOR UPDATE`), constraint `CHECK`. |
| **Validation** | Zod | Single source of truth untuk validasi request payload (runtime) dan TypeScript types (compile-time). |
| **Authentication** | JWT (`jsonwebtoken`) + `bcrypt` | Access Token (15 menit, dikirim via Header `Authorization: Bearer <token>`), Refresh Token (7 hari, httpOnly Cookie). |
| **Frontend** | React 18 + Vite + TypeScript | Build ultra-cepat, ekosistem kaya, modular. |
| **Styling** | Tailwind CSS v3 | Utility-first CSS, konsisten dalam design token (spacing, color, typography), zero runtime overhead. |
| **Icons & Charts** | Lucide React + Recharts | Visual data transaksi dinamis dan icon set berstandar modern. |

---

### 1.2 Backend Architecture & Layered Pattern

Struktur kode di `server/src` menggunakan **Clean Layered Architecture**:
```text
server/
├── prisma/
│   ├── schema.prisma           # Prisma schema definition
│   ├── migrations/             # SQL migrations history
│   └── seed.ts                 # Database seeder (Admin & Master Data)
├── src/
│   ├── @types/                 # Custom Express typings (Request with user context)
│   ├── config/                 # Env variables validator & app constants
│   ├── constants/              # Error codes, document prefixes, business limits
│   ├── controllers/            # Request handlers (parsing, delegating, HTTP response)
│   ├── middlewares/            # Auth, RBAC, Zod validator, Error handler, Rate limit
│   ├── routes/                 # Express route definitions
│   ├── services/               # Pure business logic & database transactions
│   ├── utils/                  # Helpers (token generator, document sequencer, response formatter)
│   ├── validations/            # Zod validation schemas
│   ├── app.ts                  # Express application setup
│   └── server.ts               # Server entry point & DB connection check
├── .env.example
├── tsconfig.json
└── package.json
```

#### Aturan Arsitektur:
1. **Controller** hanya bertugas membaca request (`req.body`, `req.query`, `req.params`), memanggil **Service**, dan mengembalikan HTTP response terstandarisasi.
2. **Service** memegang seluruh **Business Rules** (BR-001 s.d. BR-023). Controller tidak boleh memanggil `prisma` secara langsung.
3. Seluruh mutasi stok (`stock-in`, `stock-out`, `reversal`, `adjustment`) **wajib** dibungkus dalam `prisma.$transaction(async (tx) => { ... })` dengan pessimistic locking via `$queryRaw` jika diperlukan (`SELECT ... FOR UPDATE`).
4. **Standard API Response Formatter**:
   ```typescript
   // Sukses
   {
     success: true,
     data: T,
     meta?: { page: number; limit: number; total: number; totalPages: number }
   }

   // Gagal
   {
     success: false,
     error: {
       code: string,
       message: string,
       details?: Array<{ field: string; message: string }>
     }
   }
   ```

---

### 1.3 Database Schema Specification (`schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  ADMIN
  STAFF
  MANAGER
}

enum TransactionType {
  IN
  OUT
  ADJUSTMENT
  REVERSAL
}

model User {
  id           BigInt    @id @default(autoincrement())
  name         String    @db.VarChar(100)
  email        String    @unique @db.VarChar(150)
  passwordHash String    @map("password_hash") @db.VarChar(255)
  role         Role      @default(STAFF)
  isActive     Boolean   @default(true) @map("is_active")
  lastLoginAt  DateTime? @map("last_login_at") @db.Timestamptz
  createdAt    DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt    DateTime  @updatedAt @map("updated_at") @db.Timestamptz

  transactions StockTransaction[]
  refreshTokens RefreshToken[]

  @@map("users")
}

model RefreshToken {
  id        BigInt   @id @default(autoincrement())
  tokenHash String   @unique @map("token_hash") @db.VarChar(255)
  userId    BigInt   @map("user_id")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime @map("expires_at") @db.Timestamptz
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz

  @@map("refresh_tokens")
}

model Category {
  id          BigInt    @id @default(autoincrement())
  name        String    @unique @db.VarChar(100)
  description String?   @db.Text
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.Timestamptz

  products Product[]

  @@map("categories")
}

model Supplier {
  id            BigInt    @id @default(autoincrement())
  name          String    @unique @db.VarChar(150)
  contactPerson String?   @map("contact_person") @db.VarChar(100)
  phone         String?   @db.VarChar(30)
  email         String?   @db.VarChar(150)
  address       String?   @db.Text
  isActive      Boolean   @default(true) @map("is_active")
  createdAt     DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt     DateTime  @updatedAt @map("updated_at") @db.Timestamptz

  transactions StockTransaction[]

  @@map("suppliers")
}

model Product {
  id            BigInt    @id @default(autoincrement())
  sku           String    @unique @db.VarChar(50)
  name          String    @db.VarChar(150)
  description   String?   @db.Text
  categoryId    BigInt    @map("category_id")
  category      Category  @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  unit          String    @db.VarChar(20)
  purchasePrice Decimal   @default(0) @map("purchase_price") @db.Decimal(14, 2)
  sellingPrice  Decimal   @default(0) @map("selling_price") @db.Decimal(14, 2)
  currentStock  Int       @default(0) @map("current_stock")
  minStock      Int       @default(0) @map("min_stock")
  isActive      Boolean   @default(true) @map("is_active")
  createdAt     DateTime  @default(now()) @map("created_at") @db.Timestamptz
  updatedAt     DateTime  @updatedAt @map("updated_at") @db.Timestamptz

  items StockTransactionItem[]

  @@map("products")
}

model StockTransaction {
  id              BigInt          @id @default(autoincrement())
  docNumber       String          @unique @map("doc_number") @db.VarChar(30)
  type            TransactionType
  transactionDate DateTime        @map("transaction_date") @db.Date
  supplierId      BigInt?         @map("supplier_id")
  supplier        Supplier?       @relation(fields: [supplierId], references: [id], onDelete: Restrict)
  destination     String?         @db.VarChar(255)
  reason          String?         @db.VarChar(500)
  notes           String?         @db.VarChar(500)
  reversalOfId    BigInt?         @unique @map("reversal_of_id")
  reversalOf      StockTransaction? @relation("TransactionReversal", fields: [reversalOfId], references: [id], onDelete: Restrict)
  reversedBy      StockTransaction? @relation("TransactionReversal")
  createdBy       BigInt          @map("created_by")
  creator         User            @relation(fields: [createdBy], references: [id], onDelete: Restrict)
  createdAt       DateTime        @default(now()) @map("created_at") @db.Timestamptz

  items StockTransactionItem[]

  @@map("stock_transactions")
}

model StockTransactionItem {
  id             BigInt           @id @default(autoincrement())
  transactionId  BigInt           @map("transaction_id")
  transaction    StockTransaction @relation(fields: [transactionId], references: [id], onDelete: Restrict)
  productId      BigInt           @map("product_id")
  product        Product          @relation(fields: [productId], references: [id], onDelete: Restrict)
  quantityChange Int              @map("quantity_change")
  stockBefore    Int              @map("stock_before")
  stockAfter     Int              @map("stock_after")
  unitCost       Decimal?         @map("unit_cost") @db.Decimal(14, 2)

  @@unique([transactionId, productId])
  @@map("stock_transaction_items")
}

model DocumentSequence {
  docType    TransactionType @map("doc_type")
  seqDate    DateTime        @map("seq_date") @db.Date
  lastNumber Int             @default(0) @map("last_number")

  @@id([docType, seqDate])
  @@map("document_sequences")
}
```

*Catatan Migrasi Tambahan (Custom SQL Migrations)*:
Menambahkan database-level check constraints:
- `ALTER TABLE products ADD CONSTRAINT chk_products_current_stock_non_negative CHECK (current_stock >= 0);`
- `ALTER TABLE products ADD CONSTRAINT chk_products_min_stock_non_negative CHECK (min_stock >= 0);`
- `ALTER TABLE stock_transaction_items ADD CONSTRAINT chk_items_quantity_nonzero CHECK (quantity_change <> 0);`

---

### 1.4 Frontend Architecture (`client/src`)

```text
client/
├── src/
│   ├── assets/                 # SVGs, logo placeholder
│   ├── components/             # Reusable atomic UI components
│   │   ├── common/             # Button, Input, Select, Modal, Toast, Badge, Card
│   │   ├── forms/              # FormItemRow, SearchableProductSelect
│   │   ├── layout/             # AppLayout, Sidebar, Navbar, PageHeader
│   │   └── tables/             # DataTable, Pagination, EmptyState, TableSkeleton
│   ├── context/                # AuthContext (user session, role, token in-memory)
│   ├── hooks/                  # useAuth, useDebounce, usePagination
│   ├── pages/                  # Page-level route views (Dashboard, Products, etc.)
│   ├── services/               # API clients (authService, productService, stockService, etc.)
│   ├── types/                  # Shared TypeScript interfaces & DTOs
│   ├── utils/                  # Currency formatter (IDR), Date formatters, CSV export helper
│   ├── App.tsx                 # Route definitions & ProtectedRoute wrappers
│   └── main.tsx
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## BAGIAN 2: GRANULAR EXECUTION PLAN (TASK BREAKDOWN)

Pengerjaan dibagi ke dalam **8 Tahap (Phase)** yang modular dan teruji. Setiap task memiliki kriteria selesai (*Acceptance Verification*).

```mermaid
flowchart TD
    P1[Phase 1: Project Setup & Tooling] --> P2[Phase 2: Database Modeling & Seeding]
    P2 --> P3[Phase 3: Auth & RBAC Core]
    P3 --> P4[Phase 4: Master Data API]
    P4 --> P5[Phase 5: Stock Core Engine IN/OUT/ADJ/REV]
    P5 --> P6[Phase 6: Reporting & Dashboard API]
    P6 --> P7[Phase 7: Frontend Application]
    P7 --> P8[Phase 8: End-to-End Testing & Polish]
```

---

### PHASE 1: Project Setup & Monorepo Foundation
*Fokus: Membangun struktur monorepo, tooling TypeScript, konfigurasi Express, dan koneksi PostgreSQL lokal.*

- [ ] **Task 1.1**: Setup direktori monorepo (`server/`, `client/`, `.gitignore`, `README.md` dasar).
- [ ] **Task 1.2**: Inisialisasi `server/` (Node.js, TypeScript `tsconfig.json`, ESLint, Prettier, nodemon/tsx).
- [ ] **Task 1.3**: Setup Express base app (`app.ts`, `server.ts`, middleware `cors`, `helmet`, `express.json()`).
- [ ] **Task 1.4**: Setup standard global error handler & response utilities (`ApiResponse`, `ApiError`).
- [ ] **Task 1.5**: Implementasi endpoint `GET /api/v1/health` untuk verifikasi server aktif.
- **Verification**: `npm run dev` pada server berjalan mulus, request `GET http://localhost:5000/api/v1/health` menghasilkan `200 OK`.

---

### PHASE 2: Database Modeling, Prisma Migrations & Seeder
*Fokus: Definisi skema data, migrasi PostgreSQL lokal, custom constraints, dan seeder.*

- [ ] **Task 2.1**: Instalasi `@prisma/client` & `prisma` CLI di `server/`. Konfigurasi file `.env` ke PostgreSQL lokal.
- [ ] **Task 2.2**: Tulis `prisma/schema.prisma` sesuai spesifikasi Bagian 1.3.
- [ ] **Task 2.3**: Jalankan `npx prisma migrate dev --name init_ims_schema`.
- [ ] **Task 2.4**: Tambahkan custom SQL migration untuk constraints `CHECK (current_stock >= 0)`.
- [ ] **Task 2.5**: Buat script `prisma/seed.ts` (Akun Admin default: `admin@ims.local`, 5 kategori, 5 supplier, 10 produk awal).
- [ ] **Task 2.6**: Tes query Prisma Client via simple test script / Prisma Studio (`npx prisma studio`).
- **Verification**: Seluruh tabel terbuat di PostgreSQL lokal, seeding berhasil, `npx prisma studio` menampilkan data awal.

---

### PHASE 3: Authentication, Session & RBAC
*Fokus: Autentikasi JWT yang aman (Access Token in-memory + Refresh Token httpOnly), hashing password, dan middleware otorisasi role.*

- [ ] **Task 3.1**: Buat skema validasi Zod untuk Auth (`loginSchema`, `changePasswordSchema`).
- [ ] **Task 3.2**: Implementasi utilitas keamanan: `hashPassword`, `comparePassword`, `generateTokens` (JWT).
- [ ] **Task 3.3**: Buat `AuthService` & `AuthController`:
  - `POST /api/v1/auth/login` (rate limit, return access token, set refresh cookie).
  - `POST /api/v1/auth/logout` (clear refresh cookie, hapus session dari DB).
  - `POST /api/v1/auth/refresh` (rotasi refresh token, terbitkan access token baru).
  - `GET /api/v1/auth/me` (informasi current user login).
  - `PATCH /api/v1/auth/password` (ganti password mandiri).
- [ ] **Task 3.4**: Buat middleware `authenticate` (ekstraksi Bearer token, validasi status `isActive`).
- [ ] **Task 3.5**: Buat middleware `authorize(...allowedRoles)` untuk penegakan RBAC.
- [ ] **Task 3.6**: Buat modul `User Management` (Khusus ADMIN):
  - `GET /api/v1/users`, `POST /api/v1/users`, `PUT /api/v1/users/:id`, `PATCH /api/v1/users/:id/status`.
  - Penegakan aturan BR-020 (tidak bisa nonaktifkan diri sendiri / admin terakhir).
- **Verification**: Test endpoint auth & user management via Thunder Client / Postman (Login token bekerja, RBAC menolak non-admin dengan 403).

---

### PHASE 4: Master Data API (Categories, Suppliers, Products)
*Fokus: REST API CRUD master data dengan pagination, filtering, search, dan soft-delete rules.*

- [ ] **Task 4.1**: Modul Kategori (`categories`):
  - Zod schema (`name` unik, sanitasi trim).
  - Controller & Service: `GET` (list + jumlah produk), `POST`, `PUT`, `DELETE` (tolak jika masih dipakai produk - BR-014).
- [ ] **Task 4.2**: Modul Supplier (`suppliers`):
  - Zod schema (validasi email, phone opsional).
  - Controller & Service: `GET` (search, isActive filter), `POST`, `PUT`, `DELETE` (soft-delete jika berelasi transaksi - BR-013).
- [ ] **Task 4.3**: Modul Produk (`products`):
  - Zod schema (SKU uppercase regex, numeric non-negative).
  - Penegakan BR-010: Produk baru dibuat selalu dengan `currentStock = 0`.
  - Service: `GET /products` (search SKU/nama, category filter, stock status: all/low/out, pagination).
  - Service: `GET /products/:id` (detail lengkap + 10 mutasi stok terakhir).
  - Service: `POST /products` & `PUT /products/:id` (field `currentStock` diproteksi dari pengeditan manual - BR-006).
  - Service: `DELETE /products/:id` (soft-delete jika punya riwayat transaksi - BR-013).
- **Verification**: Test CRUD produk, coba ubah current_stock via endpoint PUT (harus terabaikan/error), pastikan pagination bekerja.

---

### PHASE 5: Stock Core Engine (Atomic Transactions, Reversal & Adjustment)
*Fokus: Jantung sistem inventori. Eksekusi mutasi stok yang atomik, immutable, anti race-condition, dan pencatatan ledger.*

- [ ] **Task 5.1**: Helper `DocumentNumberGenerator`:
  - Mengelola `document_sequences` dengan format `PREFIX-YYYYMMDD-XXXX`.
  - Lock sequence row dalam database transaction untuk mencegah duplicate nomor dokumen.
- [ ] **Task 5.2**: Core Stock Transaction Engine (`StockTransactionService`):
  - Buat method atomic `executeStockChange(tx, { type, docNumber, items, userId, ... })`.
  - Menghitung dan menyimpan snapshot: `stockBefore`, `quantityChange`, `stockAfter`.
  - Update `products.current_stock` dalam transaksi yang sama.
- [ ] **Task 5.3**: Modul Stock In (`POST /api/v1/stock-in`):
  - Validasi: Supplier aktif, item 1-50, qty > 0.
  - Eksekusi penambahan stok, simpan snapshot `unitCost`.
- [ ] **Task 5.4**: Modul Stock Out (`POST /api/v1/stock-out`):
  - Validasi: Tujuan wajib diisi.
  - Pessimistic locking: Ambil stok produk dengan lock, validasi `currentStock >= requestedQty` (BR-002, BR-004).
  - Return error 422 detail jika salah satu produk tidak cukup stok.
- [ ] **Task 5.5**: Modul Stock Adjustment (`POST /api/v1/stock-adjustments`):
  - Validasi: Alasan wajib (opname, rusak, dll.), quantityChange non-zero (+ atau -).
  - Memastikan penyesuaian minus tidak membuat stok < 0.
- [ ] **Task 5.6**: Modul Reversal (`POST /api/v1/transactions/:id/reverse`):
  - Khusus ADMIN (BR-015). Alasan pembatalan minimal 10 karakter.
  - Hanya transaksi IN/OUT yang belum pernah dibatalkan.
  - Membalikkan mutasi seluruh item, validasi stok tidak menjadi negatif (BR-016).
- [ ] **Task 5.7**: Read Transactions API:
  - `GET /api/v1/transactions` (filter tanggal, jenis transaksi, supplier, pagination).
  - `GET /api/v1/transactions/:id` (detail lengkap header, items, link reversal).
- **Verification**: Test simultan (concurrency test) pada stok terbatas: Stock Out tidak pernah menghasilkan stok negatif. Reversal berhasil mengembalikan stok.

---

### PHASE 6: Reporting & Dashboard API
*Fokus: Agregasi data performan tinggi, visualisasi chart, dan export file CSV & PDF.*

- [ ] **Task 6.1**: Endpoint Dashboard (`/api/v1/dashboard/*`):
  - `GET /dashboard/summary`: Kartu ringkasan (total produk, kategori, supplier, total stok, valuasi persediaan).
  - `GET /dashboard/transaction-chart`: Data per hari 7/30/90 hari (Stock In qty vs Stock Out qty) untuk Recharts.
  - `GET /dashboard/low-stock`: Top 10 produk dengan `current_stock <= min_stock`.
- [ ] **Task 6.2**: Endpoint Laporan Stok (`GET /api/v1/reports/stock`):
  - Agregasi stok, status stok, valuasi per baris (`stok * purchasePrice`), dan total valuasi.
- [ ] **Task 6.3**: Endpoint Laporan Transaksi Ledger (`GET /api/v1/reports/transactions`):
  - Flat report per baris item mutasi stok, filter rentang tanggal, filter jenis.
- [ ] **Task 6.4**: Export Engine CSV:
  - Utility streaming CSV dengan UTF-8 BOM (kompatibel Excel tanpa format rusak).
  - `GET /reports/stock/export?format=csv` & `GET /reports/transactions/export?format=csv`.
- [ ] **Task 6.5**: Export Engine PDF:
  - Utility PDF generator (menggunakan `pdfmake` atau `pdfkit`) dengan header resmi, metadata cetak, dan tabel data rapi.
  - `GET /reports/stock/export?format=pdf` & `GET /reports/transactions/export?format=pdf`.
- **Verification**: Query dashboard responsif (<200ms lokal), file CSV dan PDF berhasil terdownload dan terbaca rapi.

---

### PHASE 7: Frontend Application Development
*Fokus: UI/UX profesional (mengikuti prinsip clean, no-slop design), state management, validasi form dinamis, dan role conditional rendering.*

- [ ] **Task 7.1**: Setup Frontend `client/` (Vite, React 18, TypeScript, Tailwind CSS, Lucide React).
- [ ] **Task 7.2**: Design System & Base Components:
  - Token warna konsisten (Slate/Zinc neutral, Indigo/Blue accent yang terarah).
  - Komponen inti: `Button` (loading state), `Input`, `Select`, `Badge`, `Card`, `Modal`, `Toast/Alert`.
  - Layout: `Sidebar`, `Navbar`, `Header` dengan indikator profil & role.
- [ ] **Task 7.3**: Auth Flow & Routing:
  - Axios instance dengan auto-refresh token interceptor.
  - `AuthContext` (menyimpan user state & role).
  - Protected Routes (`<RequireAuth>`, `<RequireRole roles={[...]} />`).
  - Halaman Login (`/login`) dengan error state jelas.
- [ ] **Task 7.4**: Halaman Dashboard (`/`):
  - Widget kartu metrik utama (Skeleton loader saat fetch).
  - Grafik Recharts (Bar/Area Chart Barang Masuk vs Keluar).
  - Tabel interaktif daftar stok rendah dengan tombol aksi cepat.
- [ ] **Task 7.5**: Halaman Master Data (Produk, Kategori, Supplier):
  - DataTable modular (search debounce, filter dropdown, pagination).
  - Form modal Kategori & Supplier.
  - Halaman Form Produk (`/products/new`, `/products/:id/edit`).
  - Detail Produk (`/products/:id`) lengkap dengan tab Riwayat Mutasi Stok.
- [ ] **Task 7.6**: Halaman Transaksi (Stock In & Stock Out):
  - Form dinamis multi-item (`useFieldArray`): tambah baris, hapus baris, total otomatis.
  - Searchable dropdown produk dengan preview sisa stok langsung pada Stock Out.
  - Handling error inline per baris jika stok tidak cukup.
- [ ] **Task 7.7**: Halaman Riwayat Transaksi & Detail Reversal:
  - Riwayat filter tanggal & jenis dokumen.
  - Halaman Detail Dokumen Transaksi (`/transactions/:id`).
  - Modal Konfirmasi Pembatalan Transaksi (Reversal) khusus Admin.
- [ ] **Task 7.8**: Halaman Laporan & User Management:
  - Tab Laporan Stok & Laporan Mutasi.
  - Tombol Export CSV & PDF dengan indikator proses unduh.
  - Halaman User Management (Admin only): CRUD user, toggle aktif, reset password.
- **Verification**: Seluruh 20 User Story di PRD dapat dioperasikan dari browser tanpa runtime error di console.

---

### PHASE 8: Integration Testing, Audit & Portfolio Polish
*Fokus: Verifikasi acceptance criteria, konsistensi data ledger, dokumentasi, dan kesiapan portofolio.*

- [ ] **Task 8.1**: Ledger Consistency Audit Script:
  - Buat script SQL/Node.js untuk memvalidasi: `SUM(quantity_change) == current_stock` pada semua produk.
- [ ] **Task 8.2**: Automated Tests untuk Critical Path:
  - Unit/Integration test untuk Stock In, Stock Out (validasi saldo minus), dan Reversal.
  - Test otorisasi RBAC (pastikan Staff/Manager ditolak 403 pada endpoint terproteksi).
- [ ] **Task 8.3**: Dokumentasi Lengkap Portofolio:
  - `README.md` utama: Arsitektur sistem, ERD diagram, cuplikan screenshot, panduan setup lokal <5 menit.
  - Postman Collection / OpenAPI spec export untuk memudahkan reviewer.
- **Verification**: Seluruh Acceptance Criteria (AC-001 s.d. AC-018 di PRD) terpenuhi 100%.

---

## Standar Kualitas Pengerjaan (Engineering & Antislop Guidelines)

1. **Strict TypeScript**: Hindari pemakaian `any`. Semua response, DTO, dan parameter memiliki interface/type yang jelas.
2. **Clean UI State Handling (C-4 Resilience)**: Setiap tabel dan widget wajib memiliki 4 state:
   - *Loading* (Skeleton UI, bukan layar kosong).
   - *Empty* (Pesan informatif & tombol aksi yang relevan jika belum ada data).
   - *Error* (Pesan error yang manusiawi dengan tombol 'Coba Lagi').
   - *Success* (Data tampil rapi).
3. **Zero Dead Controls (R-26)**: Tidak ada tombol atau link yang dummy / tidak melakukan aksi.
4. **Database First Integrity**: Penegakan aturan bisnis selalu berada di database & backend service, bukan hanya di frontend form.
