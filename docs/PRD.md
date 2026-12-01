# Product Requirements Document — Inventory Management System (IMS)

| Atribut | Nilai |
|---|---|
| Versi | 1.0 (Draft untuk persetujuan) |
| Tanggal | 2 November 2026 |
| Tujuan dokumen | Single source of truth selama development |
| Tipe project | Portofolio Junior Full-Stack Web Developer |
| Stack | React + Tailwind CSS, Node.js + Express, PostgreSQL, JWT, Recharts, REST API |

## Keputusan Produk yang Sudah Dikonfirmasi

| # | Keputusan | Dampak |
|---|---|---|
| D1 | **Satu gudang** (single warehouse) | Tidak ada tabel gudang/transfer antar gudang. Stok disimpan di level produk. |
| D2 | Transaksi **immutable**; pembatalan via **transaksi pembalik (reversal)**, koreksi via **Stock Adjustment**, alasan wajib | Tidak ada edit/hapus transaksi. Riwayat stok selalu utuh. |
| D3 | Batas stok rendah **per produk** (`min_stock`) | Kolom `min_stock` di tabel produk. |
| D4 | Akun dibuat **hanya oleh Admin**, ada seed admin awal | Tidak ada halaman registrasi publik. |
| D5 | Export **CSV dan PDF** masuk MVP | Perlu library PDF di backend. Ini menambah effort (lihat risiko R-T3). |
| D6 | Transaksi **header-detail** (banyak item per dokumen) | Dua tabel transaksi, form dinamis di frontend. |
| D7 | Lacak **harga beli & harga jual**, laporan nilai stok sederhana (stok × harga beli) | Kolom harga di produk, laporan valuasi. Tanpa FIFO/average cost. |

> [!NOTE]
> Keputusan yang saya tambahkan sendiri dan masih butuh konfirmasi ditandai **[KONFIRMASI]**. Daftar lengkapnya ada di Bagian M.5.

---

# A. Product Overview

## A.1 Latar Belakang Masalah
Banyak usaha kecil-menengah masih mencatat stok lewat buku atau spreadsheet. Akibatnya:
- Data stok tidak sinkron antar staf, dan sering terjadi salah input atau input ganda.
- Tidak ada jejak siapa mengubah stok, kapan, dan mengapa.
- Barang yang hampir habis baru diketahui setelah kosong.
- Laporan persediaan harus disusun manual dan memakan waktu.

## A.2 Problem Statement
Bisnis membutuhkan satu sistem terpusat yang mencatat setiap pergerakan stok secara akurat, bisa diaudit, dan menampilkan kondisi persediaan terkini, sehingga kesalahan pencatatan berkurang dan keputusan pembelian maupun pengeluaran barang berbasis data.

## A.3 Product Vision
Menjadi sistem persediaan yang sederhana, andal, dan transparan. Setiap angka stok bisa ditelusuri ke transaksi asalnya.

## A.4 Product Goals
| ID | Goal | Terkait tujuan utama |
|---|---|---|
| G1 | Seluruh perubahan stok tercatat sebagai transaksi dengan riwayat lengkap | Mengurangi kesalahan pencatatan |
| G2 | Stok produk selalu konsisten dengan total riwayat transaksi | Informasi stok real-time |
| G3 | Pengguna dapat memantau barang masuk/keluar dalam satu dashboard | Mempermudah pemantauan |
| G4 | Laporan stok dan riwayat dapat difilter dan diexport | Mendukung pengambilan keputusan |
| G5 | Akses fitur dibatasi sesuai peran | Keamanan dan akuntabilitas |

## A.5 Target Users
Administrator, Staff Gudang, dan Manager (lihat A.6).

## A.6 User Personas

| | **Budi — Administrator** | **Sari — Staff Gudang** | **Rudi — Manager** |
|---|---|---|---|
| Usia / peran | 35, kepala operasional/IT | 26, petugas gudang | 42, manajer operasional |
| Tujuan | Sistem berjalan benar, akun terkontrol, data terjaga | Input barang masuk/keluar cepat dan tanpa salah | Tahu kondisi stok dan tren tanpa meminta laporan manual |
| Frustrasi | Staf berbagi akun, data berubah tanpa jejak | Form lambat, takut salah input yang tidak bisa diperbaiki | Laporan telat dan tidak konsisten |
| Kebutuhan utama | User management, kontrol koreksi transaksi | Form multi-item, validasi jelas, pencarian produk cepat | Dashboard, laporan, export PDF/CSV |
| Perangkat | Desktop | Desktop/tablet di gudang | Desktop/laptop, kadang HP |

## A.7 Business Objectives
| ID | Objective | Pengukuran |
|---|---|---|
| BO1 | Menghilangkan selisih stok akibat pencatatan | Selisih stok sistem vs total ledger = 0 |
| BO2 | Mempercepat pencatatan transaksi | Input transaksi 3 item ≤ 2 menit |
| BO3 | Mempercepat pembuatan laporan | Laporan dibuat ≤ 30 detik (vs manual) |
| BO4 | Mencegah kehabisan stok | Produk di bawah `min_stock` tampil di dashboard secara otomatis |
| BO5 | Menunjukkan kemampuan engineering (portofolio) | Aplikasi ter-deploy, dokumentasi lengkap, tes otomatis untuk business rules inti |

## A.8 Success Metrics
**Metrik produk** (diukur saat demo/UAT dengan data seed ±100 produk dan ±500 transaksi):

| ID | Metrik | Target |
|---|---|---|
| SM1 | Konsistensi data: `products.current_stock` = jumlah `quantity_change` ledger per produk | 100% (diverifikasi query audit) |
| SM2 | Transaksi yang membuat stok negatif | 0 |
| SM3 | Waktu respon API p95 untuk endpoint list (≤ 20 data per halaman) | ≤ 500 ms |
| SM4 | Waktu muat dashboard | ≤ 2 detik |
| SM5 | Task selesai tanpa bantuan saat uji pengguna (5 tugas inti, 3 orang) | ≥ 90% |

**Metrik portofolio:**

| ID | Metrik | Target |
|---|---|---|
| SM6 | Cakupan tes otomatis pada service business rules (stok, reversal, RBAC) | ≥ 70% |
| SM7 | Semua requirement *Must Have* lulus acceptance criteria | 100% |
| SM8 | Aplikasi live dengan akun demo, README, dan dokumentasi API | Tersedia |

---

# B. Functional Requirements

Prioritas memakai MoSCoW: **M** = Must, **S** = Should, **C** = Could, **W** = Won't (MVP).

## B.1 Authentication & Authorization

| ID | Requirement | Prio |
|---|---|---|
| FR-001 | Pengguna dapat login dengan email + password. Sistem mengembalikan JWT access token. | M |
| FR-002 | Pengguna dapat logout. Frontend menghapus token dan mengarahkan ke halaman login. | M |
| FR-003 | Sistem menyediakan endpoint profil pengguna yang sedang login (`/auth/me`). | M |
| FR-004 | Pengguna dapat mengganti password sendiri (wajib memasukkan password lama). | M |
| FR-005 | Setiap endpoint (kecuali login) mewajibkan token valid. Setiap endpoint memeriksa role sesuai matriks Bagian D (RBAC). | M |
| FR-006 | Akun nonaktif tidak dapat login, dan token akun yang dinonaktifkan ditolak pada request berikutnya. | M |
| FR-007 | Access token berumur pendek dan ada mekanisme refresh token (httpOnly cookie). | S |
| FR-008 | Pembatasan percobaan login (rate limit) untuk mencegah brute force. | M |

## B.2 Dashboard

| ID | Requirement | Prio |
|---|---|---|
| FR-010 | Menampilkan kartu ringkasan: total produk aktif, total kategori, total supplier, total stok (jumlah seluruh `current_stock` produk aktif). | M |
| FR-011 | Menampilkan ringkasan total barang masuk dan keluar (jumlah unit) pada periode default 30 hari terakhir. | M |
| FR-012 | Menampilkan grafik (Recharts) transaksi masuk vs keluar per hari untuk 30 hari terakhir. | M |
| FR-013 | Menampilkan daftar produk stok rendah (`current_stock <= min_stock` dan `min_stock > 0`), diurutkan dari yang paling kritis, maksimal 10 item dengan tautan "lihat semua". | M |
| FR-014 | Menampilkan kartu total nilai persediaan. | S |
| FR-015 | Pengguna dapat mengganti periode grafik (7 / 30 / 90 hari). | S |

## B.3 Product Management

| ID | Requirement | Prio |
|---|---|---|
| FR-020 | Menambah produk: SKU, nama, deskripsi (opsional), kategori, satuan, harga beli, harga jual, stok minimum. Stok awal selalu 0 (lihat BR-010). | M |
| FR-021 | Daftar produk dengan pencarian (nama/SKU), filter kategori, filter status stok (semua/rendah/habis), sorting, dan pagination. | M |
| FR-022 | Detail produk: seluruh atribut, stok saat ini, status stok, dan 10 riwayat pergerakan stok terakhir. | M |
| FR-023 | Edit produk. Field `current_stock` **tidak** dapat diubah lewat edit produk. | M |
| FR-024 | Hapus produk: jika belum punya riwayat transaksi, dihapus permanen. Jika sudah punya, produk dinonaktifkan (soft delete). | M |
| FR-025 | SKU unik (tanpa membedakan huruf besar/kecil) dan tidak dapat diubah setelah produk memiliki transaksi. | M |
| FR-026 | Harga beli, harga jual, dan stok minimum bernilai ≥ 0. | M |
| FR-027 | Produk wajib memiliki satu kategori. | M |
| FR-028 | Upload gambar produk. | C |

## B.4 Category Management

| ID | Requirement | Prio |
|---|---|---|
| FR-030 | CRUD kategori (nama, deskripsi). | M |
| FR-031 | Nama kategori unik (case-insensitive). | M |
| FR-032 | Kategori yang masih dipakai produk tidak dapat dihapus (error jelas dengan jumlah produk terkait). | M |

## B.5 Supplier Management

| ID | Requirement | Prio |
|---|---|---|
| FR-040 | CRUD supplier (nama, nama kontak, telepon, email, alamat, status aktif). | M |
| FR-041 | Nama supplier unik. Email (jika diisi) harus berformat valid. | M |
| FR-042 | Supplier yang sudah dipakai di transaksi tidak dapat dihapus permanen, hanya dinonaktifkan. Supplier nonaktif tidak muncul di pilihan Stock In. | M |

## B.6 Stock In (Barang Masuk)

| ID | Requirement | Prio |
|---|---|---|
| FR-050 | Membuat dokumen barang masuk dengan satu atau lebih item (produk + jumlah). | M |
| FR-051 | Supplier wajib dipilih (supplier aktif). | M |
| FR-052 | Tanggal transaksi wajib, default hari ini, tidak boleh di masa depan. | M |
| FR-053 | Catatan transaksi opsional (maks 500 karakter). | M |
| FR-054 | Nomor dokumen dibuat otomatis, format `IN-YYYYMMDD-NNNN`. | M |
| FR-055 | Saat disimpan, stok setiap produk bertambah dalam **satu database transaction**. Jika satu item gagal, seluruh dokumen dibatalkan. | M |
| FR-056 | Harga beli per unit dapat diisi per item. Default dari harga beli produk, disimpan sebagai snapshot di riwayat. | S |
| FR-057 | Halaman detail dokumen barang masuk (read-only). | M |

## B.7 Stock Out (Barang Keluar)

| ID | Requirement | Prio |
|---|---|---|
| FR-060 | Membuat dokumen barang keluar dengan satu atau lebih item. | M |
| FR-061 | Sistem menolak dokumen jika jumlah item melebihi stok tersedia (pesan menyebut produk dan sisa stok). | M |
| FR-062 | Tujuan/keterangan wajib diisi (misal: nama pelanggan, penjualan, pemakaian internal). Teks bebas, maks 255 karakter. | M |
| FR-063 | Tanggal transaksi wajib, default hari ini, tidak boleh di masa depan. | M |
| FR-064 | Nomor dokumen otomatis, format `OUT-YYYYMMDD-NNNN`. | M |
| FR-065 | Penyimpanan atomik dan aman terhadap request bersamaan (row locking) agar stok tidak pernah negatif. | M |

## B.8 Koreksi & Pembatalan Transaksi (Cross-cutting)

| ID | Requirement | Prio |
|---|---|---|
| FR-070 | **Reversal**: Admin dapat membatalkan dokumen IN/OUT dengan membuat dokumen pembalik (`REV-YYYYMMDD-NNNN`) yang menautkan ke dokumen asal. Alasan wajib (min. 10 karakter). | M |
| FR-071 | **Stock Adjustment**: Staff Gudang/Admin dapat membuat penyesuaian stok (mis. hasil stock opname, barang rusak/hilang) per item dengan jumlah +/−. Format `ADJ-YYYYMMDD-NNNN`. | M |
| FR-072 | Alasan wajib pada reversal dan adjustment. | M |
| FR-073 | Dokumen yang sudah di-reverse diberi penanda "Dibatalkan" di riwayat, dan tidak dapat di-reverse lagi. | M |

## B.9 Inventory Reports

| ID | Requirement | Prio |
|---|---|---|
| FR-080 | **Laporan stok**: SKU, nama, kategori, stok, stok minimum, status, harga beli, nilai stok. | M |
| FR-081 | **Riwayat transaksi**: daftar semua dokumen (IN, OUT, ADJ, REV) dengan detail item. | M |
| FR-082 | Filter tanggal (dari–sampai) pada riwayat transaksi. | M |
| FR-083 | Filter produk, jenis transaksi, dan supplier pada riwayat transaksi. | M |
| FR-084 | Export CSV untuk laporan stok dan riwayat transaksi. | M |
| FR-085 | Export PDF untuk laporan stok dan riwayat transaksi. | M |
| FR-086 | Total nilai persediaan = Σ (stok × harga beli saat ini) ditampilkan di laporan stok. | M |
| FR-087 | Laporan stok per tanggal tertentu (stok historis). | C |

## B.10 User Management

| ID | Requirement | Prio |
|---|---|---|
| FR-090 | Admin dapat melihat daftar pengguna (cari, filter role/status, pagination). | M |
| FR-091 | Admin dapat membuat pengguna (nama, email, password awal, role). | M |
| FR-092 | Admin dapat mengedit nama dan email pengguna. | M |
| FR-093 | Admin dapat mengubah role pengguna. | M |
| FR-094 | Admin dapat mengaktifkan/menonaktifkan akun. | M |
| FR-095 | Admin dapat mereset password pengguna lain (password sementara yang dimasukkan Admin). | S |
| FR-096 | Proteksi: Admin tidak dapat menonaktifkan/menurunkan role dirinya sendiri, dan sistem selalu menyisakan minimal satu Admin aktif. | M |
| FR-097 | Audit log aktivitas penting (login, perubahan user, reversal). | C |

---

# C. Non-Functional Requirements

## C.1 Security
| ID | Requirement | Prio |
|---|---|---|
| NFR-001 | Password disimpan sebagai hash bcrypt (cost ≥ 10), tidak pernah dikembalikan di response. | M |
| NFR-002 | Kebijakan password: minimal 8 karakter, mengandung huruf dan angka. | M |
| NFR-003 | JWT ditandatangani dengan secret dari environment variable. Masa berlaku access token ≤ 2 jam (≤ 15 menit jika FR-007 diimplementasikan). | M |
| NFR-004 | Otorisasi role dicek di **backend** pada setiap endpoint. Penyembunyian menu di frontend hanya untuk UX. | M |
| NFR-005 | Semua input divalidasi di backend (schema validation, mis. Zod/Joi). Query SQL memakai parameterized query atau ORM untuk mencegah SQL injection. | M |
| NFR-006 | Rate limit login: maks 5 percobaan gagal per 15 menit per IP+email. | M |
| NFR-007 | CORS dibatasi ke origin frontend, serta memakai `helmet` untuk HTTP security headers. | M |
| NFR-008 | Seluruh traffic produksi memakai HTTPS. Secret tidak boleh masuk repository (`.env` di `.gitignore`). | M |
| NFR-009 | Pesan error tidak membocorkan detail internal (stack trace, SQL). Pesan login gagal bersifat generik. | M |

## C.2 Performance
| ID | Requirement | Prio |
|---|---|---|
| NFR-010 | API list p95 ≤ 500 ms pada 10.000 produk dan 100.000 baris item transaksi. | M |
| NFR-011 | Semua list memakai pagination server-side (default 20, maks 100). | M |
| NFR-012 | Dashboard dimuat ≤ 2 detik. Agregasi dilakukan di database, bukan di frontend. | M |
| NFR-013 | Index sesuai Bagian H.4 untuk kolom pencarian, filter, dan join. | M |
| NFR-014 | Export laporan hingga 10.000 baris selesai ≤ 10 detik. | S |

## C.3 Scalability
| ID | Requirement | Prio |
|---|---|---|
| NFR-020 | Backend stateless (JWT), sehingga dapat dijalankan lebih dari satu instance. | M |
| NFR-021 | Arsitektur berlapis (route → controller → service → repository) agar fitur seperti multi-gudang dapat ditambah tanpa rewrite. | M |
| NFR-022 | Skema database memakai migrasi berversi. | M |

## C.4 Reliability
| ID | Requirement | Prio |
|---|---|---|
| NFR-030 | Operasi yang mengubah stok memakai database transaction dengan isolasi dan locking (`SELECT ... FOR UPDATE`). | M |
| NFR-031 | Constraint database (`CHECK current_stock >= 0`) berfungsi sebagai pengaman terakhir selain validasi aplikasi. | M |
| NFR-032 | Endpoint `/health` untuk monitoring. | M |
| NFR-033 | Backup database otomatis harian di lingkungan produksi (fitur penyedia hosting). | S |
| NFR-034 | Error tak terduga dicatat ke log terstruktur dan klien menerima response 500 yang konsisten. | M |

## C.5 Maintainability
| ID | Requirement | Prio |
|---|---|---|
| NFR-040 | Struktur kode modular per fitur, penamaan konsisten, ESLint + Prettier. | M |
| NFR-041 | Dokumentasi API (OpenAPI/Swagger atau koleksi Postman) selalu sesuai Bagian I. | M |
| NFR-042 | Unit/integration test untuk business rules inti (BR-001 s.d. BR-020). | M |
| NFR-043 | Git dengan Conventional Commits, branching sederhana, dan CI menjalankan lint + test. | S |
| NFR-044 | Konfigurasi lewat environment variable, dengan `.env.example` tersedia. | M |

## C.6 Usability
| ID | Requirement | Prio |
|---|---|---|
| NFR-050 | Pesan error spesifik dan dapat ditindaklanjuti (bukan "Terjadi kesalahan"). | M |
| NFR-051 | Validasi form inline dan tombol submit nonaktif saat proses berjalan (mencegah double submit). | M |
| NFR-052 | Aksi destruktif (hapus, reversal) memerlukan dialog konfirmasi. | M |
| NFR-053 | Pemilihan produk pada form transaksi memakai pencarian (searchable select) berdasarkan nama/SKU. | M |
| NFR-054 | Semua teks UI dalam Bahasa Indonesia. Format angka dan tanggal sesuai lokal Indonesia (Rp, dd/MM/yyyy). | M |
| NFR-055 | Aksesibilitas dasar: label form, kontras warna memadai (WCAG AA), navigasi keyboard pada form. | S |

## C.7 Responsive Design
| ID | Requirement | Prio |
|---|---|---|
| NFR-060 | Layout responsif untuk lebar ≥ 360 px (mobile), 768 px (tablet), dan ≥ 1280 px (desktop). | M |
| NFR-061 | Sidebar menjadi menu hamburger/drawer di mobile. | M |
| NFR-062 | Tabel data dapat di-scroll horizontal atau berubah menjadi tampilan kartu di mobile. | M |
| NFR-063 | Browser yang didukung: dua versi terbaru Chrome, Firefox, Edge. Safari adalah *best effort*. | M |

---

# D. User Roles & Permissions

Keterangan: ✅ = diizinkan, ❌ = ditolak, 👁 = hanya lihat.

| Fitur / Aksi | Administrator | Staff Gudang | Manager |
|---|:-:|:-:|:-:|
| Login, logout, ganti password sendiri | ✅ | ✅ | ✅ |
| Lihat dashboard | ✅ | ✅ | ✅ |
| Lihat daftar & detail produk | ✅ | ✅ | 👁 |
| Tambah / edit produk | ✅ | ✅ | ❌ |
| Hapus / nonaktifkan produk | ✅ | ❌ | ❌ |
| Lihat kategori | ✅ | ✅ | 👁 |
| Tambah / edit kategori | ✅ | ✅ | ❌ |
| Hapus kategori | ✅ | ❌ | ❌ |
| Lihat supplier | ✅ | ✅ | 👁 |
| Tambah / edit supplier | ✅ | ✅ | ❌ |
| Hapus / nonaktifkan supplier | ✅ | ❌ | ❌ |
| Buat Stock In | ✅ | ✅ | ❌ |
| Buat Stock Out | ✅ | ✅ | ❌ |
| Buat Stock Adjustment | ✅ | ✅ | ❌ |
| Reversal transaksi | ✅ | ❌ | ❌ |
| Lihat riwayat & detail transaksi | ✅ | ✅ | 👁 |
| Lihat laporan stok & riwayat | ✅ | ✅ | ✅ |
| Export CSV/PDF | ✅ | ✅ | ✅ |
| Lihat daftar pengguna | ✅ | ❌ | ❌ |
| Buat/edit pengguna, ubah role, aktif/nonaktif, reset password | ✅ | ❌ | ❌ |

> [!IMPORTANT]
> **[KONFIRMASI]** Hapus/nonaktifkan dan reversal hanya untuk Admin karena berisiko tinggi. Staff tetap bisa menambah dan mengedit untuk kelancaran operasional.

---

# E. User Stories

Format: **US-xxx** | Role | Story | Acceptance Criteria (AC) | Requirement terkait. Notasi AC: Given–When–Then.

### E.1 Authentication

**US-001 — Login** (FR-001, FR-006, FR-008)
*As a* pengguna, *I want to* login dengan email dan password, *so that* saya dapat mengakses fitur sesuai peran saya.
- AC1: Given kredensial valid dan akun aktif, when login, then diarahkan ke dashboard dan token tersimpan.
- AC2: Given email/password salah, then muncul pesan "Email atau password salah" (tanpa menyebut mana yang salah), status 401.
- AC3: Given akun nonaktif, then login ditolak dengan pesan "Akun dinonaktifkan, hubungi administrator" (403).
- AC4: Given 5 kali gagal berturut-turut dalam 15 menit, then percobaan ke-6 ditolak 429.

**US-002 — Logout** (FR-002)
*As a* pengguna, *I want to* logout, *so that* akun saya aman di perangkat bersama.
- AC1: Setelah logout, token dihapus dari penyimpanan klien dan pengguna berada di halaman login.
- AC2: Mengakses URL terproteksi setelah logout mengarahkan ke login.

**US-003 — Ganti password** (FR-004)
*As a* pengguna, *I want to* mengganti password saya, *so that* akun tetap aman.
- AC1: Password lama salah → ditolak (400/401) dengan pesan jelas.
- AC2: Password baru tidak memenuhi NFR-002 → ditolak dengan daftar aturan.
- AC3: Berhasil → pesan sukses dan login berikutnya memakai password baru.

### E.2 Dashboard

**US-004 — Ringkasan dashboard** (FR-010–013)
*As a* Manager, *I want to* melihat ringkasan stok dan tren transaksi, *so that* saya memantau kondisi persediaan tanpa membuka laporan.
- AC1: Empat kartu (produk, kategori, supplier, total stok) menampilkan angka yang sama dengan hasil query langsung ke database.
- AC2: Grafik menampilkan 30 hari terakhir, hari tanpa transaksi bernilai 0.
- AC3: Daftar stok rendah hanya memuat produk aktif dengan `current_stock <= min_stock` dan `min_stock > 0`, urut selisih terbesar.
- AC4: Dashboard dimuat ≤ 2 detik pada data uji.

### E.3 Produk, Kategori, Supplier

**US-005 — Tambah produk** (FR-020, 025–027)
*As a* Staff Gudang, *I want to* menambah produk baru, *so that* produk dapat dikelola dan ditransaksikan.
- AC1: Data valid → produk tersimpan dengan `current_stock = 0` dan muncul di daftar.
- AC2: SKU sudah ada (termasuk beda huruf besar/kecil) → ditolak 409 dengan pesan "SKU sudah digunakan".
- AC3: Field wajib kosong atau harga negatif → pesan error di field terkait, tanpa menyimpan.
- AC4: SKU otomatis disimpan huruf kapital tanpa spasi di tepi.

**US-006 — Cari & lihat produk** (FR-021, 022)
*As a* Staff Gudang/Manager, *I want to* mencari dan memfilter produk, *so that* saya cepat menemukan produk.
- AC1: Pencarian "kab" menampilkan produk yang nama atau SKU-nya memuat "kab" (case-insensitive).
- AC2: Filter kategori dan status stok dapat dikombinasikan.
- AC3: Halaman detail menampilkan 10 pergerakan terakhir dengan stok sebelum/sesudah.

**US-007 — Edit produk** (FR-023, 025)
*As a* Staff Gudang, *I want to* mengubah data produk, *so that* informasi tetap akurat.
- AC1: Perubahan nama/harga/kategori tersimpan.
- AC2: Request yang menyertakan `current_stock` diabaikan atau ditolak (stok hanya berubah lewat transaksi).
- AC3: Mengubah SKU produk yang sudah punya transaksi ditolak 422.

**US-008 — Hapus produk** (FR-024)
*As an* Administrator, *I want to* menghapus produk yang tidak diperlukan, *so that* daftar produk tetap relevan.
- AC1: Produk tanpa transaksi → terhapus permanen setelah konfirmasi.
- AC2: Produk dengan transaksi → dinonaktifkan, tidak muncul di pilihan transaksi, tetap tampil di riwayat.
- AC3: Staff Gudang yang mencoba → 403.

**US-009 — Kelola kategori** (FR-030–032)
*As a* Staff Gudang, *I want to* menambah dan mengubah kategori, *so that* produk terkelompok rapi.
- AC1: Nama unik case-insensitive; duplikat → 409.
- AC2: Admin menghapus kategori yang dipakai 3 produk → ditolak 409 dengan pesan "Kategori dipakai oleh 3 produk".
- AC3: Kategori tanpa produk dapat dihapus oleh Admin.

**US-010 — Kelola supplier** (FR-040–042)
*As a* Staff Gudang, *I want to* menyimpan data supplier dan kontaknya, *so that* saya tahu asal barang dan dapat menghubungi supplier.
- AC1: Supplier tersimpan dengan nama, kontak, telepon, email, alamat.
- AC2: Email tidak valid ditolak dengan pesan di field.
- AC3: Supplier yang pernah dipakai transaksi → hapus menjadi nonaktif, tidak muncul di form Stock In.

### E.4 Transaksi

**US-011 — Catat barang masuk** (FR-050–057)
*As a* Staff Gudang, *I want to* mencatat barang masuk dari supplier, *so that* stok bertambah sesuai penerimaan barang.
- AC1: Dokumen dengan 3 item valid → stok tiap produk bertambah sesuai jumlah dan nomor dokumen `IN-…` terbentuk.
- AC2: Setiap item menghasilkan riwayat dengan `stock_before` dan `stock_after` yang benar.
- AC3: Jumlah ≤ 0, bukan bilangan bulat, atau produk duplikat dalam satu dokumen → ditolak dengan pesan per baris.
- AC4: Tanggal masa depan atau supplier kosong → ditolak.
- AC5: Jika satu item gagal, tidak ada stok produk yang berubah (atomik).

**US-012 — Catat barang keluar** (FR-060–065)
*As a* Staff Gudang, *I want to* mencatat barang keluar, *so that* stok berkurang sesuai pengeluaran.
- AC1: Dokumen valid → stok berkurang dan nomor `OUT-…` terbentuk.
- AC2: Jumlah melebihi stok → ditolak 422 dengan pesan "Stok {nama} tidak cukup. Tersedia: {n}, diminta: {m}".
- AC3: Dua request bersamaan untuk stok 5 masing-masing meminta 4 → satu berhasil, satu ditolak, stok akhir 1 (tidak negatif).
- AC4: Tujuan kosong → ditolak.

**US-013 — Batalkan transaksi (reversal)** (FR-070, 072, 073)
*As an* Administrator, *I want to* membatalkan transaksi yang salah catat, *so that* stok kembali benar tanpa menghapus jejak.
- AC1: Reversal Stock Out → stok bertambah kembali, dokumen `REV-…` terbentuk dan menaut ke dokumen asal.
- AC2: Dokumen asal ditandai "Dibatalkan" dan tidak memiliki tombol reversal.
- AC3: Reversal Stock In yang menyebabkan stok negatif (karena sebagian sudah keluar) → ditolak 422 dengan penjelasan produk mana yang bermasalah.
- AC4: Alasan kosong atau < 10 karakter → ditolak.
- AC5: Reversal kedua pada dokumen yang sama, atau reversal pada dokumen REV/ADJ → ditolak 422.
- AC6: Staff Gudang/Manager → 403.

**US-014 — Penyesuaian stok** (FR-071, 072)
*As a* Staff Gudang, *I want to* menyesuaikan stok hasil stock opname, *so that* stok sistem sama dengan stok fisik.
- AC1: Item dengan perubahan +/− tersimpan; stok akhir sesuai dan tidak boleh negatif.
- AC2: Perubahan 0 ditolak. Alasan wajib.
- AC3: Dokumen `ADJ-…` muncul di riwayat dengan nilai perubahan bertanda.

**US-015 — Lihat riwayat transaksi** (FR-081–083)
*As a* Manager, *I want to* melihat riwayat transaksi dengan filter, *so that* saya dapat menelusuri pergerakan barang.
- AC1: Filter tanggal 1–15 hanya menampilkan dokumen dengan tanggal pada rentang tersebut (inklusif).
- AC2: Filter produk menampilkan dokumen yang memuat produk tersebut.
- AC3: Dokumen yang dibatalkan ditandai, dan dokumen REV tertaut ke asal.
- AC4: Tanggal "dari" lebih besar dari "sampai" → pesan validasi.

### E.5 Laporan

**US-016 — Laporan stok** (FR-080, 086)
*As a* Manager, *I want to* melihat laporan stok dan nilai persediaan, *so that* saya dapat merencanakan pembelian.
- AC1: Total nilai = Σ(stok × harga beli) cocok dengan perhitungan manual pada 5 sampel produk.
- AC2: Dapat difilter per kategori dan status stok.
- AC3: Produk nonaktif tidak dimasukkan secara default (ada opsi untuk menyertakan).

**US-017 — Export laporan** (FR-084, 085)
*As a* Manager, *I want to* mengexport laporan ke CSV atau PDF, *so that* saya dapat membagikannya.
- AC1: CSV terbuka di Excel dengan kolom benar (encoding UTF-8 BOM, header Indonesia).
- AC2: PDF memuat judul, periode/filter, tanggal cetak, pencetak, dan tabel yang sama dengan layar.
- AC3: Export mengikuti filter yang aktif.
- AC4: Hasil kosong → export tetap berhasil (hanya header) atau tombol dinonaktifkan dengan keterangan.

### E.6 User Management

**US-018 — Buat pengguna** (FR-091, 093)
*As an* Administrator, *I want to* membuat akun untuk staf, *so that* setiap orang memakai akun sendiri.
- AC1: Akun baru dengan role terpilih dapat langsung login.
- AC2: Email duplikat → 409.
- AC3: Non-Admin mengakses endpoint → 403.

**US-019 — Nonaktifkan akun** (FR-094, 096, 006)
*As an* Administrator, *I want to* menonaktifkan akun staf yang berhenti, *so that* mereka tidak dapat lagi mengakses sistem.
- AC1: Akun nonaktif tidak bisa login, dan token lamanya ditolak 401/403.
- AC2: Admin tidak bisa menonaktifkan dirinya sendiri atau Admin aktif terakhir.
- AC3: Data transaksi milik akun tersebut tetap utuh dan menampilkan nama pembuat.

**US-020 — Ubah role** (FR-093, 096)
*As an* Administrator, *I want to* mengubah role pengguna, *so that* hak akses sesuai tanggung jawabnya.
- AC1: Role baru berlaku pada request berikutnya (role dibaca dari DB/token yang divalidasi ulang, bukan hanya dari token lama).
- AC2: Admin tidak dapat menurunkan role dirinya sendiri.

---

# F. User Flow

### F.1 Login
```mermaid
flowchart TD
    A[Buka aplikasi] --> B{Token valid?}
    B -- Ya --> D[Dashboard]
    B -- Tidak --> C[Halaman Login]
    C --> E[Isi email dan password]
    E --> F[Submit]
    F --> G{Validasi form}
    G -- Gagal --> E
    G -- Lolos --> H[POST /auth/login]
    H --> I{Hasil}
    I -- 200 --> J[Simpan token] --> D
    I -- 401 --> K[Tampilkan pesan salah kredensial] --> E
    I -- 403 --> L[Pesan akun nonaktif] --> C
    I -- 429 --> M[Pesan terlalu banyak percobaan] --> C
```

### F.2 Menambahkan Produk
```mermaid
flowchart TD
    A[Menu Produk] --> B[Klik Tambah Produk]
    B --> C[Isi form: SKU, nama, kategori, satuan, harga, stok minimum]
    C --> D{Validasi klien}
    D -- Gagal --> C
    D -- Lolos --> E[POST /products]
    E --> F{Respons}
    F -- 201 --> G[Toast sukses, kembali ke daftar]
    F -- 409 SKU duplikat --> H[Error di field SKU] --> C
    F -- 400 --> I[Error di field terkait] --> C
    F -- 403/500 --> J[Pesan error global]
    G --> K[Stok produk 0, isi lewat Stock In]
```

### F.3 Menambahkan Kategori
```mermaid
flowchart TD
    A[Menu Kategori] --> B[Klik Tambah]
    B --> C[Modal: nama, deskripsi]
    C --> D[Simpan]
    D --> E[POST /categories]
    E --> F{Respons}
    F -- 201 --> G[Tutup modal, daftar diperbarui, toast sukses]
    F -- 409 nama ada --> H[Error di field nama] --> C
    F -- 400 --> H
```

### F.4 Mencatat Barang Masuk
```mermaid
flowchart TD
    A[Menu Barang Masuk] --> B[Klik Buat Barang Masuk]
    B --> C[Pilih supplier dan tanggal, isi catatan]
    C --> D[Tambah baris item: cari produk, isi jumlah dan harga beli]
    D --> E{Tambah item lagi?}
    E -- Ya --> D
    E -- Tidak --> F[Klik Simpan]
    F --> G{Validasi klien}
    G -- Gagal --> D
    G -- Lolos --> H[POST /stock-in]
    H --> I[Server: BEGIN, lock produk, tambah stok, tulis item + stock_before/after, COMMIT]
    I --> J{Respons}
    J -- 201 --> K[Halaman detail dokumen IN-... + toast sukses]
    J -- 400/422 --> L[Error per baris] --> D
    J -- 500 --> M[Pesan error, tidak ada data berubah]
```

### F.5 Mencatat Barang Keluar
```mermaid
flowchart TD
    A[Menu Barang Keluar] --> B[Klik Buat Barang Keluar]
    B --> C[Isi tanggal dan tujuan/keterangan]
    C --> D[Tambah item: cari produk, lihat stok tersedia, isi jumlah]
    D --> E{Jumlah > stok tersedia di UI?}
    E -- Ya --> F[Peringatan inline] --> D
    E -- Tidak --> G[Klik Simpan]
    G --> H[POST /stock-out]
    H --> I[Server: BEGIN, lock produk, cek stok >= jumlah]
    I --> J{Stok cukup semua?}
    J -- Tidak --> K[ROLLBACK, 422 + detail produk] --> D
    J -- Ya --> L[Kurangi stok, tulis item, COMMIT]
    L --> M[Detail dokumen OUT-... + toast sukses]
```

### F.6 Melihat Laporan Stok
```mermaid
flowchart TD
    A[Menu Laporan] --> B[Pilih tab Laporan Stok atau Riwayat Transaksi]
    B --> C[Atur filter: kategori, status stok / tanggal, produk, jenis]
    C --> D[GET /reports/...]
    D --> E{Ada data?}
    E -- Ya --> F[Tabel + ringkasan total]
    E -- Tidak --> G[Empty state: tidak ada data, tombol reset filter]
    F --> H{Export?}
    H -- CSV --> I[Unduh CSV sesuai filter]
    H -- PDF --> J[Unduh PDF sesuai filter]
    H -- Tidak --> K[Selesai]
```

### F.7 Koreksi Transaksi (Reversal)
```mermaid
flowchart TD
    A[Admin buka detail transaksi] --> B{Bisa di-reverse? IN/OUT, belum dibatalkan}
    B -- Tidak --> C[Tombol tidak tersedia]
    B -- Ya --> D[Klik Batalkan Transaksi]
    D --> E[Dialog: isi alasan min. 10 karakter]
    E --> F[POST /transactions/:id/reverse]
    F --> G{Stok tetap >= 0 setelah pembalikan?}
    G -- Ya --> H[Buat dokumen REV, tandai asal Dibatalkan]
    G -- Tidak --> I[422 + penjelasan; saran: buat Stock Adjustment]
```

---

# G. Business Rules

| ID | Aturan | Penegakan |
|---|---|---|
| BR-001 | **SKU unik** (case-insensitive): disimpan uppercase, spasi tepi dihapus. | `UNIQUE` index + validasi service |
| BR-002 | **Stok tidak boleh negatif.** | `CHECK (current_stock >= 0)` + validasi sebelum update |
| BR-003 | Stock In **menambah** stok sejumlah item. | Service dalam DB transaction |
| BR-004 | Stock Out **mengurangi** stok sejumlah item dan hanya jika stok cukup. | Service + row lock |
| BR-005 | Transaksi yang tercatat **tidak dapat diedit atau dihapus** oleh siapa pun (termasuk Admin). Tidak ada endpoint PUT/DELETE untuk transaksi. | Desain API + (opsional) trigger DB yang menolak UPDATE/DELETE |
| BR-006 | Setiap perubahan `current_stock` **wajib** disertai baris item transaksi (`quantity_change`, `stock_before`, `stock_after`, pembuat, waktu). Tidak ada jalur lain mengubah stok. | Satu service stok sebagai satu-satunya pintu |
| BR-007 | Akses fitur sesuai role (Bagian D), dicek di backend. | Middleware `authorize(roles)` |
| BR-008 | Akun nonaktif tidak bisa login dan token ditolak. | Middleware memeriksa `is_active` setiap request |
| BR-009 | Tanggal transaksi tidak boleh di masa depan. Mundur maksimal 30 hari **[KONFIRMASI]**. | Validasi service |
| BR-010 | Produk baru memiliki stok 0. Stok awal dimasukkan lewat Stock In (atau Adjustment untuk saldo awal) agar ledger lengkap. | Service produk |
| BR-011 | Satu dokumen tidak boleh memuat produk yang sama dua kali. Jumlah selalu bilangan bulat > 0. | Validasi + `UNIQUE(transaction_id, product_id)` |
| BR-012 | Hanya produk **aktif** dan supplier **aktif** yang bisa dipakai di transaksi baru. | Validasi service |
| BR-013 | Produk/supplier yang sudah punya transaksi **tidak dihapus permanen**, melainkan dinonaktifkan. | Service + FK `RESTRICT` |
| BR-014 | Kategori yang masih dipakai produk tidak dapat dihapus. | FK `RESTRICT` + pesan jelas |
| BR-015 | **Reversal**: hanya Admin, hanya untuk dokumen IN/OUT, hanya sekali per dokumen, wajib alasan. Menghasilkan dokumen `REV` dengan item berlawanan tanda. Dokumen asal tidak diubah, status "dibatalkan" diturunkan dari adanya dokumen REV. | Service + partial unique index `reversal_of_id` |
| BR-016 | Reversal ditolak jika membuat stok produk mana pun negatif. Solusinya Adjustment. | Validasi service |
| BR-017 | **Adjustment**: menyatakan selisih (+/−), wajib alasan, tidak dapat di-reverse (koreksi lewat adjustment baru). | Service |
| BR-018 | Nomor dokumen unik, berurutan per jenis per hari, dibuat server. | Tabel `document_sequences` + lock |
| BR-019 | Nilai persediaan = stok × harga beli produk saat ini (bukan FIFO/average). | Query laporan |
| BR-020 | Admin tidak dapat menonaktifkan atau menurunkan role dirinya sendiri, dan harus selalu ada ≥ 1 Admin aktif. | Service user |
| BR-021 | Perubahan harga produk tidak mengubah riwayat. Item transaksi menyimpan `unit_cost` sebagai snapshot. | Kolom `unit_cost` |
| BR-022 | Produk stok rendah jika `min_stock > 0` dan `current_stock <= min_stock`, dan stok habis jika `current_stock = 0`. | Query/helper |
| BR-023 | Satuan (unit) produk tidak dapat diubah setelah ada transaksi. | Service produk |

## G.1 Edge Cases

| # | Skenario | Penanganan |
|---|---|---|
| EC-01 | Dua pengguna Stock Out produk yang sama bersamaan | `SELECT ... FOR UPDATE`, request kedua menunggu lalu divalidasi ulang terhadap stok terbaru. |
| EC-02 | Double click tombol simpan / retry jaringan | Tombol dinonaktifkan saat loading. **[Should]** Header `Idempotency-Key` untuk POST transaksi. |
| EC-03 | Reversal Stock In setelah sebagian barang sudah keluar | Ditolak 422 (BR-016), disarankan Adjustment. |
| EC-04 | Reversal dokumen yang sudah di-reverse | Ditolak 422 (BR-015). |
| EC-05 | Produk dinonaktifkan setelah punya transaksi | Tidak muncul di form baru, tetap muncul di riwayat dan laporan (opsional). |
| EC-06 | Mengubah harga beli setelah transaksi | Riwayat memakai snapshot, nilai stok memakai harga terkini. |
| EC-07 | User dinonaktifkan saat sedang login | Middleware cek `is_active` setiap request, sesi berakhir. |
| EC-08 | Token kedaluwarsa saat mengisi form panjang | Frontend menangkap 401, mengarahkan ke login, dan mempertahankan draf form (Could). |
| EC-09 | Jumlah sangat besar (melebihi integer) | Batas maksimum 1.000.000 per item. |
| EC-10 | Dokumen kosong (0 item) | Ditolak 400. Minimal 1, maksimal 50 item per dokumen **[KONFIRMASI]**. |
| EC-11 | Hapus produk yang ada di dokumen lama | Ditolak karena FK, sistem menawarkan nonaktifkan. |
| EC-12 | SKU berisi spasi/huruf kecil/karakter aneh | Normalisasi (uppercase, trim). Hanya `A-Z 0-9 - _` yang diizinkan. |
| EC-13 | Zona waktu | Simpan `timestamptz` UTC, `transaction_date` bertipe `DATE` dalam zona Asia/Jakarta. |
| EC-14 | Hapus Admin terakhir | Ditolak (BR-020). |
| EC-15 | Export data besar | Batas 10.000 baris, jika lebih tampilkan pesan agar mempersempit filter. |
| EC-16 | Dua dokumen pada hari yang sama berebut nomor urut | Lock baris `document_sequences` dalam transaksi yang sama. |

---

# H. Data Requirements

> [!IMPORTANT]
> Ini adalah rancangan data, **belum ada SQL**. Mohon review dan setujui sebelum implementasi.

## H.1 Daftar Tabel

| # | Tabel | Fungsi | Prio |
|---|---|---|---|
| 1 | `users` | Akun, role, dan status | M |
| 2 | `categories` | Kategori produk | M |
| 3 | `suppliers` | Data pemasok | M |
| 4 | `products` | Master produk + stok terkini | M |
| 5 | `stock_transactions` | Header dokumen (IN, OUT, ADJ, REV) | M |
| 6 | `stock_transaction_items` | Detail item = ledger pergerakan stok | M |
| 7 | `document_sequences` | Penomoran dokumen per jenis per hari | M |
| 8 | `audit_logs` | Log aktivitas penting | C |

Role disimpan sebagai kolom ENUM/CHECK di `users`, bukan tabel terpisah. Hanya ada 3 role statis, jadi ini lebih sederhana (lihat alasan di H.5).

## H.2 Detail Atribut

### `users`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | BIGINT (identity) | **PK** | |
| name | VARCHAR(100) | NOT NULL | |
| email | VARCHAR(150) | NOT NULL, UNIQUE (lower) | Disimpan lowercase |
| password_hash | VARCHAR(255) | NOT NULL | bcrypt |
| role | VARCHAR(20) | NOT NULL, CHECK IN ('ADMIN','STAFF','MANAGER') | |
| is_active | BOOLEAN | NOT NULL, default true | |
| last_login_at | TIMESTAMPTZ | NULL | |
| created_at / updated_at | TIMESTAMPTZ | NOT NULL, default now() | |

### `categories`
| Kolom | Tipe | Constraint |
|---|---|---|
| id | BIGINT | **PK** |
| name | VARCHAR(100) | NOT NULL, UNIQUE (lower) |
| description | TEXT | NULL |
| created_at / updated_at | TIMESTAMPTZ | NOT NULL |

### `suppliers`
| Kolom | Tipe | Constraint |
|---|---|---|
| id | BIGINT | **PK** |
| name | VARCHAR(150) | NOT NULL, UNIQUE (lower) |
| contact_person | VARCHAR(100) | NULL |
| phone | VARCHAR(30) | NULL |
| email | VARCHAR(150) | NULL |
| address | TEXT | NULL |
| is_active | BOOLEAN | NOT NULL, default true |
| created_at / updated_at | TIMESTAMPTZ | NOT NULL |

### `products`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | BIGINT | **PK** | |
| sku | VARCHAR(50) | NOT NULL, UNIQUE | Uppercase |
| name | VARCHAR(150) | NOT NULL | |
| description | TEXT | NULL | |
| category_id | BIGINT | NOT NULL, **FK → categories.id** `ON DELETE RESTRICT` | |
| unit | VARCHAR(20) | NOT NULL | pcs, box, kg, dll. |
| purchase_price | NUMERIC(14,2) | NOT NULL, default 0, CHECK ≥ 0 | |
| selling_price | NUMERIC(14,2) | NOT NULL, default 0, CHECK ≥ 0 | |
| current_stock | INTEGER | NOT NULL, default 0, **CHECK ≥ 0** | Diubah hanya oleh service stok |
| min_stock | INTEGER | NOT NULL, default 0, CHECK ≥ 0 | |
| is_active | BOOLEAN | NOT NULL, default true | |
| created_at / updated_at | TIMESTAMPTZ | NOT NULL | |

### `stock_transactions` (header)
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | BIGINT | **PK** | |
| doc_number | VARCHAR(30) | NOT NULL, UNIQUE | IN-20261102-0001 |
| type | VARCHAR(12) | NOT NULL, CHECK IN ('IN','OUT','ADJUSTMENT','REVERSAL') | |
| transaction_date | DATE | NOT NULL | |
| supplier_id | BIGINT | NULL, **FK → suppliers.id** `RESTRICT` | Wajib jika IN |
| destination | VARCHAR(255) | NULL | Wajib jika OUT |
| reason | VARCHAR(500) | NULL | Wajib jika ADJUSTMENT/REVERSAL |
| notes | VARCHAR(500) | NULL | |
| reversal_of_id | BIGINT | NULL, **FK → stock_transactions.id** `RESTRICT` | Hanya untuk REVERSAL |
| created_by | BIGINT | NOT NULL, **FK → users.id** `RESTRICT` | |
| created_at | TIMESTAMPTZ | NOT NULL, default now() | Tidak ada `updated_at` (immutable) |

CHECK antar-kolom: IN → `supplier_id NOT NULL`; OUT → `destination NOT NULL`; ADJ/REV → `reason NOT NULL`; REV → `reversal_of_id NOT NULL`, selain REV → NULL.

### `stock_transaction_items` (ledger)
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | BIGINT | **PK** | |
| transaction_id | BIGINT | NOT NULL, **FK → stock_transactions.id** `RESTRICT` | |
| product_id | BIGINT | NOT NULL, **FK → products.id** `RESTRICT` | |
| quantity_change | INTEGER | NOT NULL, CHECK ≠ 0 | IN +, OUT −, ADJ ±, REV kebalikan asal |
| stock_before | INTEGER | NOT NULL, CHECK ≥ 0 | Snapshot |
| stock_after | INTEGER | NOT NULL, CHECK ≥ 0 | = before + change |
| unit_cost | NUMERIC(14,2) | NULL, CHECK ≥ 0 | Snapshot harga beli |
| | | UNIQUE (transaction_id, product_id) | |

### `document_sequences`
| Kolom | Tipe | Constraint |
|---|---|---|
| doc_type | VARCHAR(12) | **PK (composite)** |
| seq_date | DATE | **PK (composite)** |
| last_number | INTEGER | NOT NULL, default 0 |

### `audit_logs` (Could)
`id` (PK), `user_id` (FK → users, NULL), `action`, `entity`, `entity_id`, `metadata` (JSONB), `ip_address`, `created_at`.

## H.3 Relasi (ERD)

```mermaid
erDiagram
    users ||--o{ stock_transactions : "membuat (created_by)"
    suppliers |o--o{ stock_transactions : "memasok (supplier_id, hanya IN)"
    categories ||--o{ products : "mengelompokkan"
    stock_transactions ||--|{ stock_transaction_items : "memiliki"
    products ||--o{ stock_transaction_items : "bergerak pada"
    stock_transactions |o--o| stock_transactions : "dibalik oleh (reversal_of_id)"
    users |o--o{ audit_logs : "melakukan"

    users {
        bigint id PK
        varchar email UK
        varchar role
        boolean is_active
    }
    categories {
        bigint id PK
        varchar name UK
    }
    suppliers {
        bigint id PK
        varchar name UK
        boolean is_active
    }
    products {
        bigint id PK
        varchar sku UK
        bigint category_id FK
        int current_stock
        int min_stock
    }
    stock_transactions {
        bigint id PK
        varchar doc_number UK
        varchar type
        date transaction_date
        bigint supplier_id FK
        bigint reversal_of_id FK
        bigint created_by FK
    }
    stock_transaction_items {
        bigint id PK
        bigint transaction_id FK
        bigint product_id FK
        int quantity_change
        int stock_before
        int stock_after
    }
```

| Relasi | Kardinalitas | Penjelasan |
|---|---|---|
| categories → products | 1 : N | Satu kategori punya banyak produk. Satu produk tepat satu kategori. Hapus kategori ditolak jika masih dipakai. |
| suppliers → stock_transactions | 1 : N (opsional) | Supplier hanya terisi pada dokumen IN. |
| users → stock_transactions | 1 : N | Mencatat siapa pembuat dokumen (akuntabilitas). User tidak dihapus, hanya dinonaktifkan. |
| stock_transactions → items | 1 : N (min. 1) | Header-detail. Dokumen tanpa item tidak boleh ada (divalidasi service). |
| products → items | 1 : N | Semua pergerakan stok produk dapat ditelusuri. |
| stock_transactions → stock_transactions | 1 : 0..1 | REVERSAL menunjuk dokumen asal. Satu dokumen hanya bisa dibalik sekali. |

## H.4 Rekomendasi Constraint & Index

**Constraint penting**
- `products.current_stock >= 0` (pengaman BR-002).
- `stock_transaction_items.stock_after = stock_before + quantity_change`.
- Partial unique index `ON stock_transactions(reversal_of_id) WHERE reversal_of_id IS NOT NULL`: satu reversal per dokumen.
- Unique case-insensitive: `UNIQUE INDEX ON users (lower(email))`, `categories (lower(name))`, `suppliers (lower(name))`.
- Seluruh FK memakai `ON DELETE RESTRICT`.
- (Opsional) Trigger yang menolak `UPDATE/DELETE` pada `stock_transactions` dan `stock_transaction_items` untuk menegakkan BR-005 di level database.

**Index**

| Tabel | Index | Alasan |
|---|---|---|
| products | UNIQUE(sku) | Validasi dan pencarian SKU |
| products | (category_id) | Filter kategori dan cek FK |
| products | GIN/`pg_trgm` pada `name` atau `lower(name)` | Pencarian nama (opsional: ILIKE biasa cukup untuk MVP) |
| products | partial `(current_stock, min_stock) WHERE is_active` | Query stok rendah di dashboard |
| stock_transactions | (transaction_date DESC, id DESC) | Riwayat dan filter tanggal |
| stock_transactions | (type, transaction_date) | Filter jenis + tanggal, grafik dashboard |
| stock_transactions | (supplier_id) | Filter supplier |
| stock_transaction_items | (transaction_id) | Join header-detail |
| stock_transaction_items | (product_id, id DESC) | Riwayat pergerakan produk |
| audit_logs | (created_at DESC) | Penelusuran |

## H.5 Keputusan Desain & Alasannya

| Keputusan | Alasan |
|---|---|
| `current_stock` disimpan di `products` (denormalisasi) **dan** ledger di items | Baca stok cepat (O(1)), dan ledger tetap menjadi sumber kebenaran yang dapat diaudit. Konsistensi dijaga lewat satu service + DB transaction + query audit (SM1). |
| Satu tabel item untuk semua jenis transaksi (`quantity_change` bertanda) | Lebih sederhana daripada tabel terpisah IN/OUT. Query riwayat satu tabel. |
| Reversal sebagai dokumen baru | Prinsip akuntansi append-only. Riwayat tidak pernah hilang dan audit mudah. |
| Role sebagai kolom, bukan tabel `roles` | Hanya 3 role tetap. Mudah dimigrasi ke tabel jika kelak dinamis. |
| `BIGINT identity` sebagai PK | Standar PostgreSQL modern. UUID tidak diperlukan untuk skala ini. |
| Uang `NUMERIC(14,2)` | Menghindari kesalahan pembulatan float. |
| Refresh token (FR-007) belum dimodelkan | Masih *Should*. Jika dipakai, tambah tabel `refresh_tokens` (hash token, user_id, expires_at, revoked_at). |

---

# I. API Requirements

## I.1 Konvensi Umum

- Base URL: `/api/v1`. Format JSON. Autentikasi: header `Authorization: Bearer <token>`.
- Singkatan role: **A** = Admin, **S** = Staff Gudang, **M** = Manager.
- Respons sukses: `{ "success": true, "data": ..., "meta": { "page", "limit", "total", "totalPages" } }`
- Respons error: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [ { "field": "...", "message": "..." } ] } }`
- Query list standar: `page` (default 1), `limit` (default 20, maks 100), `search`, `sortBy`, `order` (`asc|desc`).

**Makna status code (konsisten di seluruh API)**

| Code | Arti |
|---|---|
| 200 / 201 / 204 | Berhasil / dibuat / berhasil tanpa body |
| 400 | Request tidak valid (validasi format, field wajib, tipe data) |
| 401 | Tidak terautentikasi (token hilang/invalid/kedaluwarsa, kredensial salah) |
| 403 | Terautentikasi tetapi tidak berhak (role atau akun nonaktif) |
| 404 | Data tidak ditemukan |
| 409 | Konflik data unik (SKU, email, nama) atau data masih dipakai (relasi) |
| 422 | Melanggar business rule (stok tidak cukup, sudah dibatalkan, dll.) |
| 429 | Terlalu banyak request |
| 500 | Kesalahan server |

> Semua endpoint selain `/auth/login` dan `/health` dapat menghasilkan **401, 403 (jika role tidak sesuai), 500**. Kolom "Status" hanya mencantumkan kode sukses dan kode spesifik endpoint tersebut.

## I.2 Auth

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-001 | POST | `/auth/login` | Login | Body: `email`, `password` | `{ token, expiresIn, user:{id,name,email,role} }` | Tidak | Publik | 200, 400, 401, 403, 429 |
| API-002 | POST | `/auth/logout` | Logout (sisi klien, mencabut refresh token jika ada) | – | `204` | Ya | A S M | 204 |
| API-003 | GET | `/auth/me` | Profil pengguna login | – | `{ user }` | Ya | A S M | 200, 401 |
| API-004 | PATCH | `/auth/password` | Ganti password sendiri | Body: `currentPassword`, `newPassword` | `{ message }` | Ya | A S M | 200, 400, 401 |
| API-005 | POST | `/auth/refresh` *(Should)* | Perbarui access token | Cookie refresh token | `{ token, expiresIn }` | Cookie | A S M | 200, 401 |
| API-006 | GET | `/health` | Cek kesehatan layanan | – | `{ status:"ok" }` | Tidak | Publik | 200, 503 |

## I.3 Users

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-010 | GET | `/users` | Daftar pengguna | Query: `search`, `role`, `isActive`, paging | `data:[user]`, `meta` | Ya | A | 200 |
| API-011 | POST | `/users` | Buat pengguna | Body: `name`, `email`, `password`, `role` | `201` `{ user }` | Ya | A | 201, 400, 409 |
| API-012 | GET | `/users/:id` | Detail pengguna | – | `{ user }` | Ya | A | 200, 404 |
| API-013 | PUT | `/users/:id` | Edit nama/email/role | Body: `name`, `email`, `role` | `{ user }` | Ya | A | 200, 400, 404, 409, 422 (ubah role diri/Admin terakhir) |
| API-014 | PATCH | `/users/:id/status` | Aktif/nonaktifkan | Body: `isActive` | `{ user }` | Ya | A | 200, 404, 422 (BR-020) |
| API-015 | PATCH | `/users/:id/password` *(Should)* | Reset password oleh Admin | Body: `newPassword` | `{ message }` | Ya | A | 200, 400, 404 |

## I.4 Categories

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-020 | GET | `/categories` | Daftar kategori | Query: `search`, paging (`limit=all` untuk dropdown) | `data:[{id,name,description,productCount}]` | Ya | A S M | 200 |
| API-021 | POST | `/categories` | Tambah | Body: `name`, `description?` | `201` `{ category }` | Ya | A S | 201, 400, 409 |
| API-022 | GET | `/categories/:id` | Detail | – | `{ category }` | Ya | A S M | 200, 404 |
| API-023 | PUT | `/categories/:id` | Edit | Body: `name`, `description?` | `{ category }` | Ya | A S | 200, 400, 404, 409 |
| API-024 | DELETE | `/categories/:id` | Hapus | – | `204` | Ya | A | 204, 404, 409 (masih dipakai) |

## I.5 Suppliers

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-030 | GET | `/suppliers` | Daftar supplier | Query: `search`, `isActive`, paging | `data:[supplier]` | Ya | A S M | 200 |
| API-031 | POST | `/suppliers` | Tambah | Body: `name`, `contactPerson?`, `phone?`, `email?`, `address?` | `201` `{ supplier }` | Ya | A S | 201, 400, 409 |
| API-032 | GET | `/suppliers/:id` | Detail | – | `{ supplier }` | Ya | A S M | 200, 404 |
| API-033 | PUT | `/suppliers/:id` | Edit (termasuk `isActive`) | Body seperti POST + `isActive?` | `{ supplier }` | Ya | A S | 200, 400, 404, 409 |
| API-034 | DELETE | `/suppliers/:id` | Hapus permanen jika belum dipakai, selain itu nonaktifkan | – | `200` `{ deleted:true/false, deactivated:true/false }` | Ya | A | 200, 404 |

## I.6 Products

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-040 | GET | `/products` | Daftar produk | Query: `search`, `categoryId`, `stockStatus` (`all\|low\|out`), `isActive`, paging, sort | `data:[{id,sku,name,category,unit,purchasePrice,sellingPrice,currentStock,minStock,stockStatus}]` | Ya | A S M | 200, 400 |
| API-041 | POST | `/products` | Tambah | Body: `sku`, `name`, `description?`, `categoryId`, `unit`, `purchasePrice`, `sellingPrice`, `minStock` | `201` `{ product }` | Ya | A S | 201, 400, 404 (kategori), 409 (SKU) |
| API-042 | GET | `/products/:id` | Detail + 10 pergerakan terakhir | – | `{ product, recentMovements:[...] }` | Ya | A S M | 200, 404 |
| API-043 | PUT | `/products/:id` | Edit (tanpa `currentStock`) | Body seperti POST | `{ product }` | Ya | A S | 200, 400, 404, 409, 422 (SKU/unit terkunci) |
| API-044 | DELETE | `/products/:id` | Hapus permanen jika belum ada transaksi, selain itu nonaktifkan | – | `200` `{ deleted, deactivated }` | Ya | A | 200, 404 |
| API-045 | PATCH | `/products/:id/status` | Aktifkan ulang/nonaktifkan | Body: `isActive` | `{ product }` | Ya | A | 200, 404 |
| API-046 | GET | `/products/:id/movements` | Riwayat pergerakan produk | Query: `dateFrom`, `dateTo`, paging | `data:[{date,docNumber,type,quantityChange,stockBefore,stockAfter}]` | Ya | A S M | 200, 404 |

## I.7 Transaksi Stok

Request body dokumen: `items: [{ productId, quantity, unitCost? }]` (1–50 item). Response sukses: `201` dengan dokumen lengkap (header + item + `stockBefore/After`).

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-050 | POST | `/stock-in` | Buat barang masuk | `supplierId`, `transactionDate`, `notes?`, `items[]` | `201` `{ transaction }` | Ya | A S | 201, 400, 404 (produk/supplier), 422 (nonaktif, tanggal tidak valid) |
| API-051 | POST | `/stock-out` | Buat barang keluar | `destination`, `transactionDate`, `notes?`, `items[]` (tanpa `unitCost`) | `201` `{ transaction }` | Ya | A S | 201, 400, 404, 422 (stok tidak cukup: `details:[{productId,available,requested}]`) |
| API-052 | POST | `/stock-adjustments` | Buat penyesuaian | `reason`, `transactionDate`, `items:[{productId, quantityChange}]` | `201` `{ transaction }` | Ya | A S | 201, 400, 404, 422 (stok jadi negatif) |
| API-053 | POST | `/transactions/:id/reverse` | Batalkan dokumen IN/OUT | Body: `reason` (min. 10 karakter) | `201` `{ reversal, original }` | Ya | A | 201, 400, 404, 422 (sudah dibatalkan, jenis tidak bisa dibalik, stok jadi negatif) |
| API-054 | GET | `/transactions` | Riwayat semua dokumen | Query: `type`, `dateFrom`, `dateTo`, `productId`, `supplierId`, `search` (no. dokumen), paging | `data:[{id,docNumber,type,date,partner,itemCount,totalQty,createdBy,isReversed}]` | Ya | A S M | 200, 400 |
| API-055 | GET | `/transactions/:id` | Detail dokumen | – | `{ transaction, items:[...], reversal?, reversalOf? }` | Ya | A S M | 200, 404 |

> Tidak ada `PUT`/`DELETE` untuk transaksi (BR-005). Request tersebut menghasilkan 404/405.

## I.8 Dashboard

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-060 | GET | `/dashboard/summary` | Kartu ringkasan | Query: `days` (default 30) | `{ totalProducts, totalCategories, totalSuppliers, totalStock, stockInQty, stockOutQty, inventoryValue }` | Ya | A S M | 200 |
| API-061 | GET | `/dashboard/transaction-chart` | Data grafik | Query: `days` (7/30/90) | `data:[{date, stockIn, stockOut}]` | Ya | A S M | 200, 400 |
| API-062 | GET | `/dashboard/low-stock` | Produk stok rendah | Query: `limit` (default 10) | `data:[{id,sku,name,currentStock,minStock}]` | Ya | A S M | 200 |

## I.9 Reports

| ID | Method | URL | Fungsi | Request | Response sukses | Auth | Role | Status |
|---|---|---|---|---|---|---|---|---|
| API-070 | GET | `/reports/stock` | Laporan stok | Query: `categoryId`, `stockStatus`, `includeInactive`, paging | `{ data:[{sku,name,category,unit,currentStock,minStock,status,purchasePrice,stockValue}], summary:{totalItems,totalStock,totalValue} }` | Ya | A S M | 200, 400 |
| API-071 | GET | `/reports/stock/export` | Export laporan stok | Query: filter sama + `format=csv\|pdf` | File (`text/csv; charset=utf-8` / `application/pdf`) | Ya | A S M | 200, 400, 422 (> 10.000 baris) |
| API-072 | GET | `/reports/transactions` | Laporan riwayat transaksi (level item) | Query: `dateFrom`, `dateTo`, `productId`, `type`, `supplierId`, paging | `{ data:[{date,docNumber,type,sku,productName,quantityChange,stockBefore,stockAfter,partner,createdBy}], summary:{totalIn,totalOut} }` | Ya | A S M | 200, 400 |
| API-073 | GET | `/reports/transactions/export` | Export riwayat transaksi | Query: filter sama + `format=csv\|pdf` | File | Ya | A S M | 200, 400, 422 |

---

# J. UI/UX Requirements

## J.0 Struktur Umum
- Layout: sidebar (menu sesuai role), header (nama pengguna, role, menu logout), area konten.
- Komponen bersama: tabel data (paging, sort), searchable select, modal konfirmasi, toast, skeleton loader, badge status (Normal, Stok rendah, Habis, Dibatalkan), breadcrumb.
- **State standar** (berlaku semua halaman kecuali disebutkan lain):
  - **Loading**: skeleton untuk tabel dan kartu, spinner pada tombol submit.
  - **Empty**: ilustrasi/ikon + teks "Belum ada data" + tombol aksi utama (jika berhak). Hasil filter kosong → "Tidak ada data yang sesuai" + tombol "Reset filter".
  - **Success**: toast hijau ("Produk berhasil ditambahkan"), data diperbarui otomatis.
  - **Error**: error validasi inline di field, error server lewat toast merah/alert dengan tombol "Coba lagi". 401 → ke login, 403 → halaman "Akses ditolak".

## J.1 Halaman

### 1. Login (`/login`)
- **Tujuan**: autentikasi.
- **Komponen**: logo, field email, field password (toggle tampil), tombol Masuk.
- **Informasi**: tidak ada data sensitif. Info akun demo (di lingkungan demo).
- **Interaksi**: submit dengan Enter, validasi saat blur.
- **State**: Loading (tombol spinner), Error (alert merah di atas form: kredensial salah/akun nonaktif/terlalu banyak percobaan), Success (redirect dashboard). Empty: tidak berlaku.

### 2. Dashboard (`/`)
- **Tujuan**: gambaran cepat kondisi persediaan.
- **Komponen**: 4–5 kartu ringkasan, kartu masuk/keluar periode, grafik bar/line Recharts (masuk vs keluar), tabel stok rendah.
- **Informasi**: lihat FR-010–015.
- **Interaksi**: ganti periode grafik, klik produk stok rendah → detail produk, klik "Lihat semua" → daftar produk filter stok rendah, tooltip grafik.
- **State**: Loading (skeleton per widget), Empty (grafik: "Belum ada transaksi pada periode ini"; stok rendah: "Semua stok aman 🎉"), Error (per widget, bisa dimuat ulang independen).

### 3. Product Management (`/products`, `/products/new`, `/products/:id`, `/products/:id/edit`)
- **Tujuan**: kelola master produk.
- **Komponen**: toolbar (search, filter kategori, filter status stok, tombol Tambah), tabel, form produk (modal atau halaman), halaman detail dengan tab Informasi / Riwayat Pergerakan.
- **Informasi**: SKU, nama, kategori, satuan, harga beli/jual, stok, stok minimum, badge status.
- **Interaksi**: cari (debounce 400 ms), sort, paging, tambah, edit, hapus (konfirmasi, hanya Admin), tombol aksi disembunyikan sesuai role.
- **State**: standar + Error khusus SKU duplikat di field SKU. Dialog hapus menjelaskan hasilnya ("akan dinonaktifkan karena memiliki riwayat transaksi").

### 4. Category Management (`/categories`)
- **Tujuan**: kelola kategori.
- **Komponen**: tabel (nama, deskripsi, jumlah produk), tombol Tambah, modal form, dialog hapus.
- **Interaksi**: tambah/edit lewat modal, hapus (Admin) dengan konfirmasi.
- **State**: standar + Error: hapus kategori terpakai → pesan "Kategori dipakai oleh N produk".

### 5. Supplier Management (`/suppliers`)
- **Tujuan**: kelola pemasok dan kontaknya.
- **Komponen**: tabel (nama, kontak, telepon, email, status), modal/halaman form, filter status.
- **Interaksi**: tambah/edit, nonaktifkan/hapus (Admin), tautan telepon/email.
- **State**: standar + Error: validasi email/nama duplikat.

### 6. Stock In (`/stock-in`, `/stock-in/new`)
- **Tujuan**: mencatat barang masuk.
- **Komponen**: daftar dokumen IN (no. dokumen, tanggal, supplier, total item, total qty); form: supplier (select), tanggal (date picker, maks hari ini), catatan, tabel item dinamis (searchable select produk, jumlah, harga beli, tombol hapus baris, tombol "Tambah item"), ringkasan total, tombol Simpan/Batal.
- **Interaksi**: tambah/hapus baris, produk yang sudah dipilih tidak muncul lagi di baris lain, konfirmasi jika membatalkan form berisi data.
- **State**: Loading (tombol simpan + dropdown), Empty (daftar kosong → "Belum ada barang masuk" + tombol buat), Success (redirect ke detail + toast "Barang masuk IN-… tersimpan"), Error (per baris + alert global jika server gagal, data form tidak hilang).

### 7. Stock Out (`/stock-out`, `/stock-out/new`)
- **Tujuan**: mencatat barang keluar.
- **Komponen**: sama seperti Stock In, tetapi dengan field tujuan/keterangan, dan kolom "Stok tersedia" di tiap baris.
- **Interaksi**: jumlah > stok tersedia menampilkan peringatan inline dan tombol simpan nonaktif.
- **State**: standar + Error 422 stok tidak cukup menandai baris produk bermasalah dengan stok terbaru.

### 8. Transaction History (`/transactions`, `/transactions/:id`)
- **Tujuan**: menelusuri semua dokumen stok.
- **Komponen**: filter (rentang tanggal, jenis, produk, supplier, no. dokumen), tabel, badge jenis (IN/OUT/ADJ/REV), badge "Dibatalkan", halaman detail (header, tabel item dengan stok sebelum/sesudah, tautan dokumen terkait). Tombol "Batalkan Transaksi" (Admin) + modal alasan. Tombol "Penyesuaian Stok" untuk membuat ADJ (Admin/Staff).
- **Interaksi**: filter, buka detail, reversal.
- **State**: standar + Error 422 reversal ditampilkan di dalam modal dengan saran Adjustment.

### 9. Inventory Reports (`/reports`)
- **Tujuan**: laporan stok dan riwayat, dengan export.
- **Komponen**: tab (Laporan Stok | Riwayat Transaksi), panel filter, kartu ringkasan (total item, total stok, total nilai / total masuk, total keluar), tabel, tombol Export CSV dan Export PDF.
- **Interaksi**: terapkan/reset filter, export (tombol loading sampai unduhan siap).
- **State**: standar + Error export (> 10.000 baris → "Persempit filter Anda").

### 10. User Management (`/users`) — Admin saja
- **Tujuan**: kelola akun.
- **Komponen**: tabel (nama, email, role badge, status, terakhir login), filter role/status, modal buat/edit, toggle status, aksi reset password.
- **Interaksi**: buat, edit, ubah role, toggle aktif (dengan konfirmasi). Toggle dan role dinonaktifkan pada baris diri sendiri.
- **State**: standar + Error 422 untuk BR-020 dengan pesan jelas.

### 11. Halaman pendukung
- Profil / Ganti Password (`/profile`), 403 Akses Ditolak, 404 Tidak Ditemukan.

---

# K. MVP Scope (MoSCoW)

| Kategori | Fitur |
|---|---|
| **Must Have** | Login/logout, JWT, RBAC 3 role (FR-001–006, 008) • Ganti password sendiri • Dashboard (kartu, grafik, stok rendah) • CRUD produk dengan SKU unik, harga, stok min • CRUD kategori • CRUD supplier • Stock In & Stock Out header-detail, atomik, validasi stok • Reversal (Admin) & Stock Adjustment • Riwayat transaksi + filter tanggal/produk • Laporan stok + nilai persediaan • **Export CSV dan PDF** (D5) • User management (CRUD, role, aktif/nonaktif, proteksi Admin terakhir) • Seed data & akun demo • Test otomatis business rules inti • Responsive layout • Deployment + README |
| **Should Have** | Refresh token (FR-007) • Nilai persediaan di dashboard (FR-014) • Filter periode grafik (FR-015) • Harga beli per item Stock In (FR-056) • Reset password oleh Admin (FR-095) • `Idempotency-Key` • CI (lint + test) • Backup DB harian • Dokumentasi Swagger |
| **Could Have** | Audit log (FR-097) • Upload gambar produk • Laporan stok per tanggal historis (FR-087) • Dark mode • Draf form tersimpan saat token kedaluwarsa • Import produk via CSV • Notifikasi email stok rendah |
| **Won't Have (MVP)** | Multi-gudang & transfer antar gudang • Purchase Order / Sales Order & invoice • FIFO/LIFO/average cost • Barcode/QR scanner • Batch/serial/expired date • Integrasi pihak ketiga (akuntansi, e-commerce) • Aplikasi mobile native • Multi-bahasa/multi-mata uang • Approval workflow • Registrasi mandiri • Multi-tenant |

> [!WARNING]
> Karena D5 (PDF) dan D6 (header-detail) dipilih masuk MVP, cakupan MVP lebih besar dari versi paling sederhana. Jika waktu mepet, **fallback**: tunda PDF ke Should (CSV tetap Must). Ini keputusan Anda, dan saya sarankan menetapkan titik evaluasi di akhir Milestone 4.

---

# L. Acceptance Criteria per Fitur Utama

Acceptance criteria detail per skenario ada di Bagian E (US-001–US-020). Tabel berikut adalah kriteria penerimaan tingkat fitur yang dapat diukur untuk UAT.

| ID | Fitur | Kriteria yang Dapat Diuji | Req |
|---|---|---|---|
| AC-001 | Auth | Login valid → 200 + token dalam ≤ 1 detik. Password salah → 401. Akun nonaktif → 403. 6 percobaan gagal / 15 menit → 429. | FR-001, 006, 008 |
| AC-002 | RBAC | Untuk setiap sel ❌ pada matriks Bagian D ada tes otomatis yang menghasilkan 403. Tanpa token → 401. Cakupan 100% endpoint. | FR-005 |
| AC-003 | Dashboard | Angka kartu = hasil query SQL referensi pada dataset seed. Grafik memuat tepat 30 titik data. Muat ≤ 2 detik. | FR-010–013 |
| AC-004 | Produk | SKU duplikat (termasuk beda kapital) → 409. Harga/stok min negatif → 400. Stok awal selalu 0. Produk bertransaksi dihapus → `is_active=false`, bukan hilang. Pencarian + filter mengembalikan hasil benar pada 5 kasus uji. | FR-020–027 |
| AC-005 | Kategori | Nama duplikat → 409. Hapus kategori terpakai → 409 + jumlah produk. Hapus kategori kosong → 204. | FR-030–032 |
| AC-006 | Supplier | Email tidak valid → 400. Supplier bertransaksi tidak hilang permanen. Supplier nonaktif tidak muncul di dropdown Stock In. | FR-040–042 |
| AC-007 | Stock In | Stok setelah = stok sebelum + jumlah untuk 100% item. Satu item invalid → tidak ada stok berubah. Nomor dokumen unik dan berurutan. Tanggal masa depan → ditolak. | FR-050–057 |
| AC-008 | Stock Out | Jumlah > stok → 422 dan stok tidak berubah. 2 request paralel (uji konkurensi) tidak pernah menghasilkan stok < 0. Tujuan wajib. | FR-060–065 |
| AC-009 | Reversal | Setelah reversal, stok produk = stok sebelum dokumen asal (jika tidak ada transaksi lain). Reversal ganda ditolak. Reversal yang membuat stok negatif ditolak. Dokumen asal tidak berubah (hash baris sama). Hanya Admin. | FR-070, 072, 073 |
| AC-010 | Adjustment | Stok akhir sesuai, tidak negatif. Alasan wajib. Tercatat di riwayat dengan tanda +/−. | FR-071, 072 |
| AC-011 | Integritas ledger | Query audit: untuk semua produk, `current_stock = SUM(quantity_change)` → 0 selisih setelah seluruh suite tes dan data seed. Tidak ada endpoint PUT/DELETE transaksi (404/405). | BR-005, 006 |
| AC-012 | Riwayat | Filter tanggal inklusif benar pada batas awal/akhir. Filter produk dan jenis dapat dikombinasikan. Paging stabil dan konsisten. | FR-081–083 |
| AC-013 | Laporan stok | Total nilai = Σ(stok × harga beli), toleransi 0 pada 5 sampel. Kolom status benar (Normal/Rendah/Habis). | FR-080, 086 |
| AC-014 | Export | CSV dan PDF memuat jumlah baris sama dengan hasil filter. CSV terbuka benar di Excel (UTF-8 BOM). Export ≤ 10 detik untuk 10.000 baris. | FR-084, 085 |
| AC-015 | User management | Buat user berhasil dan dapat login. Email duplikat → 409. Menonaktifkan diri/Admin terakhir → 422. User nonaktif → request berikutnya 401/403. | FR-090–096 |
| AC-016 | Responsif | Semua halaman dapat digunakan tanpa scroll horizontal halaman penuh pada 360 px (tabel boleh scroll internal). Diuji di 3 breakpoint. | NFR-060–062 |
| AC-017 | Keamanan | Tidak ada password/hash di response API. Payload SQL injection dasar (`' OR 1=1 --`) tidak mengubah hasil. `npm audit` tanpa vulnerability *high/critical*. | NFR-001, 005 |
| AC-018 | Deployment | Aplikasi dapat diakses via HTTPS publik, `/health` = 200, README memungkinkan orang lain menjalankan secara lokal dalam ≤ 15 menit. | SM8 |

---

# M. Risks & Assumptions

## M.1 Risiko Teknis
| ID | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| R-T1 | Race condition pada update stok | Stok salah/negatif | DB transaction + `FOR UPDATE` + CHECK constraint + tes konkurensi |
| R-T2 | Scope terlalu besar bagi pemula | Proyek tak selesai | MVP dipecah milestone, fallback PDF → Should, kerjakan vertikal per fitur |
| R-T3 | Pembuatan PDF rumit (layout, performa) | Waktu bengkak | Gunakan library matang (mis. PDFKit/pdfmake) dengan template tabel sederhana, batas 10.000 baris |
| R-T4 | Form multi-item sulit di React (state dinamis) | Bug UI | Gunakan React Hook Form (`useFieldArray`) + validasi skema |
| R-T5 | Query dashboard/laporan lambat | UX buruk | Index (H.4), agregasi SQL, seed data uji skala besar |
| R-T6 | Migrasi skema berantakan | Data rusak | Tool migrasi berversi, jangan edit migrasi yang sudah dijalankan |
| R-T7 | Hosting gratis (cold start/batas DB) | Demo lambat | Pilih hosting yang sesuai, siapkan data seed dan skrip reset |

## M.2 Risiko Keamanan
| ID | Risiko | Mitigasi |
|---|---|---|
| R-S1 | Token JWT dicuri (XSS) | Access token berumur pendek, sanitasi output (React default escape), CSP via helmet. Rekomendasi: refresh token di httpOnly cookie. Penyimpanan access token di memori (*lihat pertanyaan Q2*). |
| R-S2 | Brute force login | Rate limit + pesan generik |
| R-S3 | Broken access control (IDOR/role bypass) | Otorisasi di backend, tes otomatis matriks role |
| R-S4 | SQL injection | Query terparameter/ORM, validasi input |
| R-S5 | Secret bocor di Git | `.env` di `.gitignore`, `.env.example`, rotasi secret jika bocor |
| R-S6 | Akun admin default lemah | Seed admin wajib ganti password saat pertama login (**[KONFIRMASI]**) / password dari env |
| R-S7 | Formula injection di CSV (`=cmd...`) | Sanitasi sel yang diawali `= + - @` saat export |

## M.3 Risiko Kesalahan Data
| ID | Risiko | Mitigasi |
|---|---|---|
| R-D1 | Stok produk tidak sinkron dengan ledger | Satu service stok, tes SM1/AC-011, skrip rekonsiliasi |
| R-D2 | Salah input jumlah oleh staf | Konfirmasi ringkasan sebelum simpan, reversal/adjustment dengan jejak |
| R-D3 | Data master duplikat (kategori/supplier mirip) | Unique case-insensitive, pencarian sebelum tambah |
| R-D4 | Perubahan harga memengaruhi laporan lama | Snapshot `unit_cost` (BR-021), valuasi dijelaskan sebagai "harga beli saat ini" |
| R-D5 | Zona waktu salah menggeser tanggal | `DATE` untuk tanggal bisnis, `timestamptz` UTC untuk audit |

## M.4 Asumsi Bisnis
| ID | Asumsi |
|---|---|
| AS-01 | Bisnis memiliki **satu gudang** dan satu mata uang (IDR). |
| AS-02 | Jumlah barang selalu bilangan bulat (tidak ada pecahan seperti 1,5 kg). **[KONFIRMASI]** |
| AS-03 | Pengguna tidak lebih dari ±20 orang, produk ≤ 10.000, transaksi ≤ 100.000 baris. |
| AS-04 | Satu produk memiliki satu satuan (tidak ada konversi box ↔ pcs). |
| AS-05 | Stock Out mencakup semua jenis pengeluaran (penjualan, pemakaian, rusak). Tidak ada modul penjualan terpisah. |
| AS-06 | Nilai persediaan memakai harga beli terkini, tidak untuk akuntansi resmi. |
| AS-07 | Semua pengguna memiliki akses internet stabil, tanpa mode offline. |
| AS-08 | Hanya ada satu role per pengguna. |
| AS-09 | Admin yang membuat akun dan menyerahkan password awal (tanpa email verifikasi/reset otomatis). |

## M.5 Keputusan yang Masih Perlu Konfirmasi
| # | Topik | Usulan default |
|---|---|---|
| Q1 | Batas mundur tanggal transaksi | 30 hari (BR-009) |
| Q2 | Penyimpanan token di frontend | Access token di memori + refresh token httpOnly cookie (lebih aman, lebih kompleks). Alternatif: `localStorage` (lebih sederhana, kurang aman) |
| Q3 | Staff boleh adjustment, reversal hanya Admin | Sesuai matriks D |
| Q4 | Seed admin wajib ganti password pertama kali | Ya |
| Q5 | Batas maksimal item per dokumen | 50 |
| Q6 | Satuan produk: teks bebas atau daftar tetap | Daftar tetap (pcs, box, pack, kg, liter, meter) |
| Q7 | Tampilkan produk nonaktif di laporan | Default disembunyikan, opsional ditampilkan |
| Q8 | ORM/Query builder (Prisma / Sequelize / Knex / `pg` murni) | Direkomendasikan Prisma atau Knex. Akan dibahas di fase desain teknis |

## M.6 Ketergantungan Antarfitur

```mermaid
flowchart LR
    AUTH[Auth + RBAC] --> USER[User Management]
    AUTH --> CAT[Kategori]
    AUTH --> SUP[Supplier]
    CAT --> PROD[Produk]
    PROD --> SIN[Stock In]
    SUP --> SIN
    PROD --> SOUT[Stock Out]
    SIN --> SOUT
    SIN --> ADJ[Adjustment]
    SIN --> REV[Reversal]
    SOUT --> REV
    SIN --> HIST[Riwayat Transaksi]
    SOUT --> HIST
    ADJ --> HIST
    REV --> HIST
    HIST --> REP[Laporan + Export]
    PROD --> REP
    HIST --> DASH[Dashboard]
    PROD --> DASH
```

---

# N. Development Roadmap

Estimasi untuk satu pengembang pemula yang bekerja paruh waktu (~10–15 jam/minggu): **±12 minggu**. Estimasi bersifat panduan dan perlu disesuaikan.

| Milestone | Durasi | Aktivitas | Deliverable / Definition of Done |
|---|---|---|---|
| **M0. Project Setup** | Minggu 1 | Repository Git (monorepo `client/` & `server/`), struktur folder, ESLint/Prettier, Vite + React + Tailwind, Express dasar, env config, koneksi PostgreSQL, endpoint `/health`, konvensi commit & branch | Aplikasi "hello world" berjalan lokal, README awal |
| **M1. Database Design** | Minggu 2 | Review ERD (Bagian H) → persetujuan → migrasi berversi, constraint & index, seed (admin, kategori, produk, supplier), skrip audit konsistensi | Migrasi dapat dijalankan dari nol, seed berhasil, ERD final di docs |
| **M2. Backend Development** | Minggu 3–6 | (a) Middleware: error handler, validasi, auth, RBAC • (b) Auth + User • (c) Category, Supplier, Product • (d) **Stock service** (satu-satunya pintu stok): IN, OUT, ADJ, REV dengan transaksi & locking • (e) Dashboard & Report • (f) Export CSV/PDF • tes unit/integrasi tiap modul | Seluruh endpoint Bagian I berfungsi, koleksi Postman/Swagger, tes business rules lulus, tes konkurensi lulus |
| **M3. Frontend Development** | Minggu 5–9 (paralel sebagian) | Layout & routing terproteksi, komponen UI dasar, halaman Login → Master data → Stock In/Out → Riwayat → Dashboard (Recharts) → Laporan → User management, responsif | Seluruh halaman Bagian J selesai dengan state loading/empty/error/success |
| **M4. Integration** | Minggu 9–10 | Sambungkan frontend ke API (service layer + interceptor token, penanganan 401/403/422), perbaiki kontrak API, UAT internal per user flow | Semua user flow Bagian F berjalan end-to-end. **Titik evaluasi scope** (fallback PDF) |
| **M5. Testing** | Minggu 10–11 | Uji acceptance criteria (Bagian E & L), uji RBAC, uji konkurensi, uji responsif 3 breakpoint, uji keamanan dasar (`npm audit`, injection), perbaikan bug, (opsional) E2E Playwright/Cypress untuk 2–3 alur utama | Laporan hasil tes, semua AC Must lulus |
| **M6. Deployment** | Minggu 11–12 | Pilih hosting (frontend: Vercel/Netlify, backend + PostgreSQL: Render/Railway/Fly/Neon), env produksi, HTTPS, CORS produksi, migrasi + seed produksi, akun demo, CI/CD sederhana | Aplikasi live, `/health` OK |
| **M7. Documentation** | Minggu 12 | README lengkap (fitur, screenshot, cara setup, akun demo), dokumentasi API, ERD & diagram arsitektur, catatan keputusan teknis (ADR singkat), video/GIF demo | Repo siap dipresentasikan ke recruiter |

**Urutan kerja yang disarankan (vertical slice):** selesaikan satu fitur penuh (DB → API → UI → tes) sebelum pindah, mulai dari Auth → Kategori (paling sederhana, untuk membangun pola) → Produk → Supplier → Stock In → Stock Out → Reversal/Adjustment → Riwayat → Dashboard → Laporan → Export → User Management.

---

# Lampiran: Rekomendasi Struktur Penjelasan "Mengapa" (untuk pembelajaran Anda)

| Keputusan | Alasan singkat |
|---|---|
| Ledger immutable + reversal | Standar akuntansi/inventori: koreksi tanpa menghapus sejarah, mudah diaudit, dan memudahkan wawancara teknis ("bagaimana menjaga integritas data?") |
| Stok disimpan di produk + ledger | Performa baca vs akurasi audit. Contoh trade-off nyata yang bisa Anda jelaskan di interview |
| RBAC di backend | Menyembunyikan tombol bukan keamanan. Kesalahan paling umum pada aplikasi pemula |
| Transaksi DB + row lock | Mencegah race condition. Pembeda kuat dibanding proyek CRUD biasa |
| Soft delete untuk data yang punya riwayat | Menjaga integritas referensi dan laporan historis |
| MoSCoW + fallback | Mengelola scope secara realistis, yaitu keterampilan product thinking |
