#!/bin/sh
set -e

echo "===================================================="
echo "    IMS BACKEND SERVICE STARTUP                     "
echo "===================================================="

DB_HOST="${DB_HOST:-db}"
DB_PORT="${DB_PORT:-5432}"

echo "--> Menunggu database siap di $DB_HOST:$DB_PORT..."
until node -e "require('net').createConnection($DB_PORT, '$DB_HOST').on('connect', () => process.exit(0)).on('error', () => process.exit(1))" 2>/dev/null; do
  echo "Database belum siap, mencoba kembali dalam 1 detik..."
  sleep 1
done
echo "--> Database terhubung!"

# 1. Jalankan migrasi Prisma
echo "--> Menjalankan migrasi database Prisma..."
npx prisma migrate deploy

# 2. Jalankan seeding awal jika diperlukan
echo "--> Menjalankan seeding akun default..."
npm run prisma:seed || echo "Seeding selesai atau akun sudah ada."

# 3. Jalankan server Node.js
echo "--> Memulai server Express API..."
exec node dist/server.js

