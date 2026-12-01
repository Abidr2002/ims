#!/usr/bin/env bash
set -e

echo "========================================================"
echo "    INVENTORY MANAGEMENT SYSTEM (ALL-IN-ONE CONTAINER)  "
echo "========================================================"

PGDATA="${PGDATA:-/var/lib/postgresql/data}"
POSTGRES_USER="${POSTGRES_USER:-postgres}"
POSTGRES_DB="${POSTGRES_DB:-ims_db}"

# 1. Setup direktori data PostgreSQL
mkdir -p "$PGDATA"
chown -R postgres:postgres "$PGDATA"
chmod 700 "$PGDATA"

# 2. Inisialisasi PostgreSQL cluster jika belum ada
if [ ! -s "$PGDATA/PG_VERSION" ]; then
    echo "--> [1/4] Menginisialisasi cluster database PostgreSQL..."
    su - postgres -c "/usr/lib/postgresql/*/bin/initdb -D $PGDATA -E UTF8"
    
    # Izinkan koneksi lokal tanpa kata sandi dalam container
    echo "local all all trust" > "$PGDATA/pg_hba.conf"
    echo "host all all 127.0.0.1/32 trust" >> "$PGDATA/pg_hba.conf"
    echo "host all all ::1/128 trust" >> "$PGDATA/pg_hba.conf"
    echo "host all all all trust" >> "$PGDATA/pg_hba.conf"
    echo "listen_addresses = '*'" >> "$PGDATA/postgresql.conf"
fi

# 3. Jalankan PostgreSQL
echo "--> [2/4] Menjalankan PostgreSQL service..."
PG_BIN=$(ls -d /usr/lib/postgresql/*/bin | head -n 1)
su - postgres -c "$PG_BIN/pg_ctl -D $PGDATA -w start"

# Verifikasi koneksi PostgreSQL siap
until su - postgres -c "$PG_BIN/pg_isready -h 127.0.0.1 -p 5432"; do
    echo "Menunggu koneksi database PostgreSQL siap..."
    sleep 1
done

# Pastikan database target ada
su - postgres -c "psql -U $POSTGRES_USER -tc \"SELECT 1 FROM pg_database WHERE datname = '$POSTGRES_DB'\" | grep -q 1 || psql -U $POSTGRES_USER -c 'CREATE DATABASE $POSTGRES_DB;'"

# 4. Jalankan Migrasi Prisma & Seeding Awal
echo "--> [3/4] Menjalankan Prisma Database Migrations..."
cd /app/server
export DATABASE_URL="${DATABASE_URL:-postgresql://$POSTGRES_USER:postgres@127.0.0.1:5432/$POSTGRES_DB?schema=public}"
export JWT_ACCESS_SECRET="${JWT_ACCESS_SECRET:-ims_super_secret_access_key_change_in_production_2026}"
export JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET:-ims_super_secret_refresh_key_change_in_production_2026}"
export JWT_ACCESS_EXPIRES_IN="${JWT_ACCESS_EXPIRES_IN:-15m}"
export JWT_REFRESH_EXPIRES_IN="${JWT_REFRESH_EXPIRES_IN:-7d}"
export CLIENT_ORIGIN="${CLIENT_ORIGIN:-*}"

# Deploy skema ke database
npx prisma migrate deploy

# Jalankan seeder akun demo jika data belum diinisialisasi
echo "--> Menjalankan seeding akun pengguna dan data master..."
npm run prisma:seed || echo "Seeding dilewati atau data telah ada."

# 5. Jalankan Backend Express di background
echo "--> [4/4] Memulai Backend Express API Server..."
node dist/server.js &
BACKEND_PID=$!

# Tunggu backend boot
sleep 2

# Cleanup handler untuk shutdown anggun (graceful shutdown)
cleanup() {
    echo ""
    echo "Menerima sinyal shutdown, menghentikan seluruh layanan..."
    kill $BACKEND_PID 2>/dev/null || true
    nginx -s stop 2>/dev/null || true
    su - postgres -c "$PG_BIN/pg_ctl -D $PGDATA stop -m fast" 2>/dev/null || true
    echo "Semua layanan telah dihentikan secara aman."
    exit 0
}
trap cleanup SIGTERM SIGINT

echo "========================================================"
echo "    SISTEM BERHASIL DIJALANKAN DENGAN SUKSES!           "
echo "    - Web Dashboard : http://localhost                  "
echo "    - Backend API   : http://localhost/api/v1/health    "
echo "    - Akun Admin    : admin@ims.local / Admin12345!     "
echo "    - Akun Staff    : staff@ims.local / Staff12345!     "
echo "    - Akun Manager  : manager@ims.local / Manager12345! "
echo "========================================================"

# Jalankan Nginx web server di foreground
nginx -g "daemon off;" &
NGINX_PID=$!

wait -n $BACKEND_PID $NGINX_PID || true
cleanup

