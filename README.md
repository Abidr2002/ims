# Inventory Management System (IMS)

Aplikasi web persediaan barang (*Inventory Management System*) tingkat enterprise berbasis **Full-Stack TypeScript**, dirancang dengan prinsip **Clean Layered Architecture**, **Immutable Transaction Ledger**, dan **Row-Level Concurrency Locking**.

Dibangun sebagai proyek portofolio komprehensif yang memenuhi standar industri modern dalam pengelolaan persediaan, otentikasi berbasis peran (RBAC), serta integritas data finansial pergudangan.

---

## Arsitektur & Teknologi

```text
├── client/          # Frontend: React 18, Vite, TypeScript, Tailwind CSS, Recharts, Lucide React
├── server/          # Backend: Node.js, Express, TypeScript, Prisma ORM, Zod, JWT
├── docs/            # Dokumentasi: PRD (Product Requirements Document), System Spec & Execution Plan
└── docker-compose.yml # PostgreSQL 16 terisolasi (Port 5434)
```

| Bagian | Teknologi | Keterangan |
|---|---|---|
| **Frontend** | React 18 + TypeScript + Vite | Performa tinggi, *strict typing*, form dinamis multi-item |
| **Styling** | Tailwind CSS v4 | Antarmuka bersih (*anti-slop design*), responsif, data-first |
| **Visualisasi** | Recharts | Grafik batang aktivitas mutasi barang masuk vs keluar |
| **Backend** | Node.js + Express.js + TypeScript | *Clean Layered Architecture* (Route $\to$ Controller $\to$ Service $\to$ Prisma) |
| **ORM** | Prisma ORM | Autogenerate types, migrasi skema berversi, ACID transaction |
| **Database** | PostgreSQL 16 (Docker) | *Row-level locking*, *check constraints* (`current_stock >= 0`) |
| **Keamanan** | JWT + bcrypt + httpOnly Cookies | Access Token (15m in-memory) + Refresh Token rotasi di database (7d) |
| **Ekspor Data**| Streaming CSV + PDFKit | CSV dengan UTF-8 BOM (anti karakter rusak di Excel) & dokumen PDF resmi |

---

## Aturan Bisnis Inti (Business Rules)

1. **Immutable Ledger (Tanpa Edit / Hapus Riwayat)**: Transaksi yang sudah tersimpan ke dalam database tidak dapat diubah atau dihapus sembarangan guna menjaga akuntabilitas audit pergudangan.
2. **Reversal Transaksi**: Pembatalan dokumen hanya dapat dilakukan oleh **Administrator** melalui transaksi pembalik (`REV-YYYYMMDD-XXXX`) dengan alasan tertulis minimal 10 karakter. Dokumen asal ditandai sebagai dibatalkan tanpa menghapus rekam jejaknya.
3. **Pencegahan Saldo Minus (Anti Race-Condition)**: Setiap mutasi pengeluaran barang (`Stock Out`) menerapkan *pessimistic locking* dan validasi ketersediaan stok di level database transaction. Jika kuantitas yang diminta melebihi stok fisik, sistem menolak request dengan status `422 Unprocessable Entity`.
4. **Stok Awal Selalu Nol**: Produk baru dibuat selalu dengan stok 0. Penambahan saldo hanya bisa dilakukan melalui dokumen transaksi resmi (`Stock In` atau `Stock Adjustment`).
5. **Role-Based Access Control (RBAC)**:
   - **Administrator**: Hak penuh mengelola pengguna, menghapus master data, dan mengeksekusi pembatalan transaksi (*reversal*).
   - **Staff Gudang**: Mengelola master produk, kategori, supplier, serta mencatat transaksi barang masuk dan keluar.
   - **Manager**: Hak pantau penuh (hanya-lihat) untuk dashboard statistik, pergerakan stok, dan laporan valuasi barang.

---

## Cara Menjalankan Aplikasi Secara Lokal

### Prasyarat
- **Node.js** (v20+ disarankan) & **npm**
- **Docker Desktop** (untuk PostgreSQL)

### 1. Jalankan Database PostgreSQL
Jalankan container database PostgreSQL khusus IMS (port 5434):
```bash
docker compose up -d
```

### 2. Setup dan Jalankan Backend (`server/`)
```bash
cd server
npm install

# Jalankan migrasi database
npx prisma migrate dev

# Jalankan seeder data awal (Admin, Kategori, Supplier, Produk sampel)
npx tsx prisma/seed.ts

# Jalankan server development
npm run dev
```
Backend API akan berjalan di: `http://localhost:5000` (Health check: `http://localhost:5000/api/v1/health`)

### 3. Setup dan Jalankan Frontend (`client/`)
Buka terminal baru:
```bash
cd client
npm install
npm run dev
```
Buka browser Anda di: `http://localhost:5173`

---

## Akun Demo Pengujian

Saat pertama kali seeding dijalankan, sistem menyediakan akun default:

| Role | Email Login | Password | Keterangan & Hak Akses |
|---|---|---|---|
| **Administrator** | `admin@ims.local` | `Admin12345!` | Hak akses penuh: CRUD master, Hapus data, Mutasi, Reversal transaksi, dan Manajemen Pengguna |
| **Staff Gudang** | `staff@ims.local` | `Staff12345!` | Operator lapangan: Input Barang Masuk, Keluar, Koreksi Stok fisik, dan Tambah/Edit Master |
| **Manager Logistik** | `manager@ims.local` | `Manager12345!` | Supervisor: Read-only Dashboard, Master Produk, Riwayat Mutasi, dan Download Laporan (CSV/PDF) |

*(Tersedia tombol satu-klik "Isi Akun Admin Default" pada halaman login untuk kemudahan review).*

---

## Uji Konsistensi Buku Besar (Ledger Audit)

Sistem dilengkapi skrip verifikasi otomatis untuk memastikan bahwa saldo fisik produk selalu 100% cocok dengan total riwayat mutasi transaksi:
```bash
cd server
npx tsx src/utils/auditConsistency.ts
```
Hasil audit:
```text
====================================================
  INVENTORY CONSISTENCY AUDIT (SM1 VERIFICATION)   
====================================================
[OK] SKU: ELK-MOU-001 | Saldo: 0  | Ledger: 0  | Selisih: 0
[OK] SKU: ELK-KEY-002 | Saldo: 0  | Ledger: 0  | Selisih: 0
[OK] SKU: ATK-KRT-001 | Saldo: 20 | Ledger: 20 | Selisih: 0
====================================================
✅ AUDIT SUKSES: 100% Saldo Produk Konsisten dengan Ledger!
====================================================
```

---

## Dokumentasi Teknis

- [Product Requirements Document (PRD)](docs/PRD.md): Rincian kebutuhan fungsional (FR), non-fungsional (NFR), diagram alur user flow Mermaid, matriks RBAC, dan spesifikasi API.
- [Technical Specification & Task Plan](docs/PLAN_AND_SPEC.md): Arsitektur berlapis, skema data Prisma, dan breakdown 8 tahap pengerjaan terukur.

