# Panduan Menjalankan Inventory Management System (Multi-Container Architecture)

Arsitektur aplikasi ini telah dipisahkan menjadi **3 service container terpisah** (Microservices Pattern):

```mermaid
flowchart LR
    Browser["🌐 Browser User (Port 3000)"]
    Nginx["📦 ims-frontend (Nginx)"]
    Backend["📦 ims-backend (Express API :5000)"]
    DB[("📦 ims-postgres (PostgreSQL 16 :5432)")]
    Volume[("💾 Volume Persisten: ims_postgres_data")]

    Browser -->|Port 3000| Nginx
    Nginx -->|SPA Static Files| Browser
    Nginx -->|Reverse Proxy /api/| Backend
    Backend -->|Prisma Client| DB
    DB --- Volume
```

1. **`db` (`ims-postgres`)**:
   - Image: `postgres:16-alpine`
   - Port eksternal: `localhost:5435`
   - Healthcheck: otomatis memastikan database siap menerima koneksi sebelum backend boot
   - Volume persisten: `ims_postgres_data`
2. **`server` (`ims-backend`)**:
   - Node.js 22 Express TypeScript API
   - Otomatis menunggu status PostgreSQL *Healthy*
   - Menjalankan migrasi Prisma (`prisma migrate deploy`) dan seeder akun otomatis
   - Port internal: `5000` (juga dapat diakses langsung dari host di `localhost:5000`)
3. **`client` (`ims-frontend`)**:
   - React 19 + Vite + Tailwind CSS yang di-bundle dan di-serve via `nginx:alpine`
   - Berfungsi sebagai web server port `80` (dipetakan ke port `3000` di host)
   - Reverse proxy `/api/` langsung ke service `server:5000` (Zero CORS issue)

---

## Cara Menjalankan (Sekali Perintah)

Jalankan perintah berikut di root folder project:

```bash
docker compose up -d
```

Atau jika ingin rebuild dari awal:
```bash
docker compose up -d --build
```

Setelah container berjalan:
- **Web Dashboard**: [http://localhost:3000](http://localhost:3000)
- **API Health Check**: [http://localhost:3000/api/v1/health](http://localhost:3000/api/v1/health) (atau via direct port [http://localhost:5000/api/v1/health](http://localhost:5000/api/v1/health))
- **PostgreSQL Database**: `localhost:5435` (User: `postgres`, Password: `postgrespassword`, Database: `ims_db`)

Untuk menghentikan:
```bash
docker compose down
```

---

## Memeriksa Status Container

```bash
docker compose ps
```
Hasil:
```text
NAME           IMAGE                                STATUS                   PORTS
ims-postgres   postgres:16-alpine                   Up (healthy)             0.0.0.0:5435->5432/tcp
ims-backend    inventory-management-system-server   Up                       0.0.0.0:5000->5000/tcp
ims-frontend   inventory-management-system-client   Up                       0.0.0.0:3000->80/tcp
```

Untuk melihat log salah satu service:
```bash
docker compose logs -f server
docker compose logs -f client
docker compose logs -f db
```

---

## Akun Pengguna Bawaan (Default Demo Accounts)

| Role | Email | Password | Hak Akses |
|---|---|---|---|
| **ADMIN** | `admin@ims.local` | `Admin12345!` | Akses penuh (Pengguna, Produk, Kategori, Transaksi, Laporan) |
| **STAFF** | `staff@ims.local` | `Staff12345!` | Operasional gudang (Barang Masuk, Barang Keluar, Stok Opname) |
| **MANAGER** | `manager@ims.local` | `Manager12345!` | Pengawasan & Analitik (Dashboard, Laporan Stok & Transaksi) |

*(Tersedia tombol klik cepat pada halaman Login untuk pengisian otomatis)*
