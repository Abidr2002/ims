import { PrismaClient, Role, TransactionType } from "@prisma/client";
import bcrypt from "bcrypt";

function toDateOnly(d: Date): Date {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

function subDays(base: Date, days: number): Date {
  const res = new Date(base);
  res.setDate(res.getDate() - days);
  return res;
}

function formatDateKey(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
}

function formatDocNumber(type: TransactionType, date: Date, seq: number): string {
  const seqStr = String(seq).padStart(4, "0");
  const prefixMap: Record<TransactionType, string> = {
    IN: "TRX-IN",
    OUT: "TRX-OUT",
    ADJUSTMENT: "TRX-ADJ",
    REVERSAL: "TRX-REV"
  };
  return `${prefixMap[type]}-${formatDateKey(date)}-${seqStr}`;
}

export async function cleanDatabase(prisma: PrismaClient): Promise<void> {
  console.log("--> Membersihkan data pengembangan dan pengujian lama...");
  await prisma.stockTransactionItem.deleteMany();
  await prisma.stockTransaction.deleteMany();
  await prisma.documentSequence.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  console.log(" Database bersih dari seluruh data lama.");
}

export async function seedDefaultUsers(prisma: PrismaClient) {
  console.log("--> Menyiapkan akun sistem (Admin, Staff, Manager)...");
  const usersToSeed = [
    {
      key: "admin" as const,
      name: "Administrator Utama",
      email: "admin@ims.local",
      role: Role.ADMIN,
      password: "Admin12345!"
    },
    {
      key: "staff" as const,
      name: "Budi Santoso (Operator Gudang)",
      email: "staff@ims.local",
      role: Role.STAFF,
      password: "Staff12345!"
    },
    {
      key: "manager" as const,
      name: "Siti Rahmawati (Kepala Gudang)",
      email: "manager@ims.local",
      role: Role.MANAGER,
      password: "Manager12345!"
    }
  ];

  const result = {} as Record<"admin" | "staff" | "manager", any>;

  for (const u of usersToSeed) {
    const existing = await prisma.user.findUnique({
      where: { email: u.email }
    });

    if (existing) {
      result[u.key] = existing;
      console.log(` User [${u.role}] already exists: ${existing.email}`);
    } else {
      const passwordHash = await bcrypt.hash(u.password, 10);
      const created = await prisma.user.create({
        data: {
          name: u.name,
          email: u.email,
          passwordHash,
          role: u.role,
          isActive: true
        }
      });
      result[u.key] = created;
      console.log(` Created user [${created.role}]: ${created.email} (password: ${u.password})`);
    }
  }

  return result;
}

async function seedCategories(prisma: PrismaClient) {
  console.log("--> Menyiapkan 6 kategori barang...");
  const categoriesData = [
    { name: "Perangkat Komputer", description: "PC, monitor, komponen hardware, dan periferal utama" },
    { name: "Aksesoris & Kabel", description: "Mouse, keyboard, kabel HDMI, adapter, dan dongle" },
    { name: "Jaringan & Networking", description: "Router, switch hub, kabel LAN Cat6, dan access point" },
    { name: "Alat Tulis Kantor (ATK)", description: "Kertas printer, ordner, map, pulpen, dan perlengkapan meja" },
    { name: "Material Packing", description: "Kardus karton, lakban, bubble wrap, dan plastik shrink wrap" },
    { name: "Penyimpanan & Rak", description: "Rak besi siku, kontainer plastik industri, dan pallet" }
  ];

  const map = new Map<string, bigint>();
  for (const c of categoriesData) {
    const created = await prisma.category.create({ data: c });
    map.set(c.name, created.id);
  }
  return map;
}

async function seedSuppliers(prisma: PrismaClient) {
  console.log("--> Menyiapkan 6 supplier resmi terverifikasi...");
  const suppliersData = [
    {
      name: "PT Mega Distribusi Komputer",
      contactPerson: "Hendra Wijaya",
      phone: "081288991122",
      email: "sales@megadistribusi.co.id",
      address: "Komplek Pergudangan Kamal Muara Blok B-12, Penjaringan, Jakarta Utara"
    },
    {
      name: "PT Graha Fiber Network",
      contactPerson: "Bambang Pamungkas",
      phone: "081377889900",
      email: "order@grahanetwork.id",
      address: "Kawasan Industri MM2100 Blok C-4, Cikarang Barat, Bekasi"
    },
    {
      name: "CV Mitra Stationery Abadi",
      contactPerson: "Dewi Lestari",
      phone: "082199887766",
      email: "dewi@mitrastationery.com",
      address: "Jl. Otista Raya No. 45A, Jatinegara, Jakarta Timur"
    },
    {
      name: "PT Triputra Sarana Packaging",
      contactPerson: "Roni Gunawan",
      phone: "085611223344",
      email: "supply@triputrapack.co.id",
      address: "Jl. Rungkut Industri III No. 8, Rungkut, Surabaya"
    },
    {
      name: "PT Surya Hardware Pratama",
      contactPerson: "Agus Pratama",
      phone: "081890123456",
      email: "halo@suryahardware.co.id",
      address: "Mangga Dua Mall Lt. 4 Blok B No. 22, Jakarta Pusat"
    },
    {
      name: "CV Gudang Sentosa Logistik",
      contactPerson: "Wahyudi",
      phone: "087788112233",
      email: "info@gudangsentosa.id",
      address: "Jl. Soekarno Hatta No. 210, Bandung"
    }
  ];

  const map = new Map<string, bigint>();
  for (const s of suppliersData) {
    const created = await prisma.supplier.create({ data: s });
    map.set(s.name, created.id);
  }
  return map;
}

async function seedProducts(prisma: PrismaClient, catMap: Map<string, bigint>) {
  console.log("--> Menyiapkan 25 jenis produk logistik & IT...");
  const pComp = catMap.get("Perangkat Komputer")!;
  const pAcc = catMap.get("Aksesoris & Kabel")!;
  const pNet = catMap.get("Jaringan & Networking")!;
  const pAtk = catMap.get("Alat Tulis Kantor (ATK)")!;
  const pPack = catMap.get("Material Packing")!;
  const pRak = catMap.get("Penyimpanan & Rak")!;

  const productsData = [
    // Perangkat Komputer
    {
      sku: "KMP-MON-001",
      name: "Monitor LED 24 Inch Full HD IPS",
      description: "Monitor 75Hz refresh rate dengan bezel tipis dan port HDMI/VGA",
      categoryId: pComp,
      unit: "unit",
      purchasePrice: 1350000,
      sellingPrice: 1680000,
      minStock: 8
    },
    {
      sku: "KMP-UPS-002",
      name: "UPS 1200VA Backup Battery 720W",
      description: "Stabilizer otomatis AVR dengan perlindungan surge protector",
      categoryId: pComp,
      unit: "unit",
      purchasePrice: 920000,
      sellingPrice: 1200000,
      minStock: 5
    },
    {
      sku: "KMP-SSD-003",
      name: "SSD NVMe M.2 1TB PCIe Gen4",
      description: "Kecepatan baca hingga 5000 MB/s, garansi distributor 5 tahun",
      categoryId: pComp,
      unit: "pcs",
      purchasePrice: 950000,
      sellingPrice: 1250000,
      minStock: 12
    },
    {
      sku: "KMP-RAM-004",
      name: "RAM DDR4 16GB 3200MHz SODIMM",
      description: "Modul memori laptop performa tinggi hemat daya 1.2V",
      categoryId: pComp,
      unit: "pcs",
      purchasePrice: 480000,
      sellingPrice: 620000,
      minStock: 10
    },

    // Aksesoris & Kabel
    {
      sku: "AKS-MOU-001",
      name: "Mouse Wireless Ergonomis 2.4GHz",
      description: "Sensor optik 1600 DPI hemat daya baterai AA tahan 12 bulan",
      categoryId: pAcc,
      unit: "pcs",
      purchasePrice: 75000,
      sellingPrice: 115000,
      minStock: 15
    },
    {
      sku: "AKS-KEY-002",
      name: "Mechanical Keyboard Tenkeyless Blue Switch",
      description: "Layout 87 tombol RGB backlit dengan kabel type-c detachable",
      categoryId: pAcc,
      unit: "pcs",
      purchasePrice: 280000,
      sellingPrice: 420000,
      minStock: 10
    },
    {
      sku: "AKS-HDM-003",
      name: "Kabel HDMI 2.0 4K 60Hz 3 Meter Braided",
      description: "Konektor gold-plated dengan pelindung nylon tebal tahan tekukan",
      categoryId: pAcc,
      unit: "pcs",
      purchasePrice: 45000,
      sellingPrice: 75000,
      minStock: 20
    },
    {
      sku: "AKS-WEB-004",
      name: "Webcam Full HD 1080p with Built-in Mic",
      description: "Auto focus kamera web dengan cover privasi fisik untuk meeting",
      categoryId: pAcc,
      unit: "unit",
      purchasePrice: 210000,
      sellingPrice: 310000,
      minStock: 10
    },
    {
      sku: "AKS-HDS-005",
      name: "Headset USB Office with Noise Canceling",
      description: "Headphone binaural busa empuk nyaman dipakai sepanjang hari",
      categoryId: pAcc,
      unit: "pcs",
      purchasePrice: 165000,
      sellingPrice: 245000,
      minStock: 10
    },
    {
      sku: "AKS-FDS-006",
      name: "Flashdisk USB 3.2 64GB Metal Casing",
      description: "Flash drive tahan air dan guncangan dengan gantungan kunci",
      categoryId: pAcc,
      unit: "pcs",
      purchasePrice: 65000,
      sellingPrice: 95000,
      minStock: 25
    },

    // Jaringan & Networking
    {
      sku: "NET-SWH-001",
      name: "Switch Hub Gigabit 8-Port Metal Unmanaged",
      description: "Switch jaringan plug and play hemat daya tanpa kipas bising",
      categoryId: pNet,
      unit: "unit",
      purchasePrice: 295000,
      sellingPrice: 395000,
      minStock: 6
    },
    {
      sku: "NET-RTR-002",
      name: "Wireless Router Dual-Band AC1200 Gigabit",
      description: "Router 4 antena gain tinggi mendukung mode AP dan Range Extender",
      categoryId: pNet,
      unit: "unit",
      purchasePrice: 385000,
      sellingPrice: 520000,
      minStock: 6
    },
    {
      sku: "NET-LAN-003",
      name: "Kabel UTP Cat6 305 Meter Box Roll 23AWG",
      description: "Kabel tembaga murni untuk instalasi jaringan kantor berkecepatan 1Gbps",
      categoryId: pNet,
      unit: "box",
      purchasePrice: 1250000,
      sellingPrice: 1550000,
      minStock: 4
    },
    {
      sku: "NET-CRJ-004",
      name: "Konektor RJ45 Cat6 Gold Plated (Isi 50 pcs)",
      description: "Konektor modular plug kristal presisi transmisi stabil",
      categoryId: pNet,
      unit: "box",
      purchasePrice: 60000,
      sellingPrice: 90000,
      minStock: 15
    },

    // Alat Tulis Kantor (ATK)
    {
      sku: "ATK-HVS-001",
      name: "Kertas HVS A4 80gsm PaperOne (500 Lembar)",
      description: "Kertas fotokopi putih bersih derajat keputihan tinggi tidak mudah macet",
      categoryId: pAtk,
      unit: "rim",
      purchasePrice: 46000,
      sellingPrice: 58000,
      minStock: 30
    },
    {
      sku: "ATK-HVS-002",
      name: "Kertas HVS F4 75gsm Sinar Dunia (500 Lembar)",
      description: "Kertas folio untuk administrasi arsip legal dan laporan resmi",
      categoryId: pAtk,
      unit: "rim",
      purchasePrice: 48000,
      sellingPrice: 60000,
      minStock: 25
    },
    {
      sku: "ATK-ORD-003",
      name: "Ordner Bantex Folio 7cm Lever Arch File",
      description: "Map tebal penyimpan dokumen arsip dengan label punggung dapat diganti",
      categoryId: pAtk,
      unit: "pcs",
      purchasePrice: 28000,
      sellingPrice: 38000,
      minStock: 20
    },
    {
      sku: "ATK-PEN-004",
      name: "Pulpen Gel Hitam 0.5mm (Kotak Isi 12 pcs)",
      description: "Tinta cepat kering anti bocor nyaman digenggam",
      categoryId: pAtk,
      unit: "box",
      purchasePrice: 32000,
      sellingPrice: 45000,
      minStock: 15
    },
    {
      sku: "ATK-TNT-005",
      name: "Tinta Printer Epson 003 Black Original 65ml",
      description: "Tinta botol botol anti tumpah kualitas cetak tajam tahan lama",
      categoryId: pAtk,
      unit: "pcs",
      purchasePrice: 82000,
      sellingPrice: 105000,
      minStock: 12
    },

    // Material Packing
    {
      sku: "PCK-LAK-001",
      name: "Lakban Bening 2 Inch 90 Yard Tebal 45 Mikron",
      description: "Pita perekat OPP daya lekat ekstra kuat untuk segel kardus",
      categoryId: pPack,
      unit: "roll",
      purchasePrice: 9500,
      sellingPrice: 15000,
      minStock: 40
    },
    {
      sku: "PCK-BBL-002",
      name: "Bubble Wrap Roll Putih 50m x 1.25m Tebal",
      description: "Plastik gelembung pelindung benturan paket elektronik rentan pecah",
      categoryId: pPack,
      unit: "roll",
      purchasePrice: 115000,
      sellingPrice: 160000,
      minStock: 10
    },
    {
      sku: "PCK-KRD-003",
      name: "Kardus Karton Corrugated Box Ukuran 30x20x15",
      description: "Box karton single wall kokoh tahan tumpuk untuk paket ekspedisi",
      categoryId: pPack,
      unit: "pcs",
      purchasePrice: 4500,
      sellingPrice: 7500,
      minStock: 50
    },
    {
      sku: "PCK-STR-004",
      name: "Stretch Film Plastik Wrapping 50cm x 250m",
      description: "Plastik wrapping pembungkus palet bening elastis kedap air dan debu",
      categoryId: pPack,
      unit: "roll",
      purchasePrice: 68000,
      sellingPrice: 95000,
      minStock: 10
    },

    // Penyimpanan & Rak
    {
      sku: "RAK-BES-001",
      name: "Rak Gudang Besi Siku Lubang 5 Tingkat 100x40x200",
      description: "Rak serbaguna kapasitas 100kg per ambalan cat anti karat powder coating",
      categoryId: pRak,
      unit: "unit",
      purchasePrice: 780000,
      sellingPrice: 1050000,
      minStock: 3
    },
    {
      sku: "RAK-KNT-002",
      name: "Kontainer Industri Plastik Rabbit Bening 50 Liter",
      description: "Kotak kontainer box bertumpuk bahan PP murni tahan banting",
      categoryId: pRak,
      unit: "pcs",
      purchasePrice: 110000,
      sellingPrice: 155000,
      minStock: 15
    }
  ];

  const map = new Map<string, any>();
  for (const p of productsData) {
    const created = await prisma.product.create({
      data: {
        ...p,
        currentStock: 0,
        isActive: true
      }
    });
    map.set(p.sku, created);
  }

  return map;
}

interface SimulatedTransaction {
  dateOffset: number;
  type: TransactionType;
  supplierName?: string;
  destination?: string;
  notes: string;
  operator: "admin" | "staff";
  items: Array<{ sku: string; qty: number; unitCost?: number }>;
  isReversed?: boolean;
  reversalReason?: string;
}

async function simulateTransactions(
  prisma: PrismaClient,
  users: { admin: any; staff: any; manager: any },
  suppliers: Map<string, bigint>,
  products: Map<string, any>
) {
  console.log("--> Mensimulasikan riwayat pergerakan stok selama 45 hari terakhir...");

  const today = new Date();
  const sequenceCounters: Record<string, number> = {};

  const getNextSeq = (type: TransactionType, date: Date) => {
    const key = `${type}_${formatDateKey(date)}`;
    sequenceCounters[key] = (sequenceCounters[key] || 0) + 1;
    return sequenceCounters[key];
  };

  const scenarios: SimulatedTransaction[] = [
    // === MINGGU 1: PENGADAAN AWAL GUDANG (42 - 38 hari lalu) ===
    {
      dateOffset: 42,
      type: "IN",
      supplierName: "PT Mega Distribusi Komputer",
      notes: "Penerimaan pengadaan batch pertama monitor dan komponen komputer PO-2026-001",
      operator: "staff",
      items: [
        { sku: "KMP-MON-001", qty: 25, unitCost: 1350000 },
        { sku: "KMP-UPS-002", qty: 15, unitCost: 920000 },
        { sku: "KMP-SSD-003", qty: 40, unitCost: 950000 },
        { sku: "KMP-RAM-004", qty: 35, unitCost: 480000 }
      ]
    },
    {
      dateOffset: 41,
      type: "IN",
      supplierName: "PT Surya Hardware Pratama",
      notes: "Pengiriman stok aksesoris kantor & periferal PO-2026-002",
      operator: "staff",
      items: [
        { sku: "AKS-MOU-001", qty: 60, unitCost: 75000 },
        { sku: "AKS-KEY-002", qty: 30, unitCost: 280000 },
        { sku: "AKS-HDM-003", qty: 80, unitCost: 45000 },
        { sku: "AKS-WEB-004", qty: 25, unitCost: 210000 },
        { sku: "AKS-HDS-005", qty: 30, unitCost: 165000 },
        { sku: "AKS-FDS-006", qty: 100, unitCost: 65000 }
      ]
    },
    {
      dateOffset: 40,
      type: "IN",
      supplierName: "PT Graha Fiber Network",
      notes: "Pengadaan infrastruktur jaringan LAN kantor cabang PO-2026-003",
      operator: "admin",
      items: [
        { sku: "NET-SWH-001", qty: 18, unitCost: 295000 },
        { sku: "NET-RTR-002", qty: 20, unitCost: 385000 },
        { sku: "NET-LAN-003", qty: 12, unitCost: 1250000 },
        { sku: "NET-CRJ-004", qty: 40, unitCost: 60000 }
      ]
    },
    {
      dateOffset: 39,
      type: "IN",
      supplierName: "CV Mitra Stationery Abadi",
      notes: "Restock bulanan ATK & kertas printer PO-2026-004",
      operator: "staff",
      items: [
        { sku: "ATK-HVS-001", qty: 120, unitCost: 46000 },
        { sku: "ATK-HVS-002", qty: 80, unitCost: 48000 },
        { sku: "ATK-ORD-003", qty: 60, unitCost: 28000 },
        { sku: "ATK-PEN-004", qty: 50, unitCost: 32000 },
        { sku: "ATK-TNT-005", qty: 35, unitCost: 82000 }
      ]
    },
    {
      dateOffset: 38,
      type: "IN",
      supplierName: "PT Triputra Sarana Packaging",
      notes: "Suplai material packing kiriman logistik PO-2026-005",
      operator: "staff",
      items: [
        { sku: "PCK-LAK-001", qty: 150, unitCost: 9500 },
        { sku: "PCK-BBL-002", qty: 30, unitCost: 115000 },
        { sku: "PCK-KRD-003", qty: 250, unitCost: 4500 },
        { sku: "PCK-STR-004", qty: 25, unitCost: 68000 },
        { sku: "RAK-BES-001", qty: 8, unitCost: 780000 },
        { sku: "RAK-KNT-002", qty: 45, unitCost: 110000 }
      ]
    },

    // === MINGGU 2: PENGELUARAN DIVISI IT & PROYEK (35 - 30 hari lalu) ===
    {
      dateOffset: 35,
      type: "OUT",
      destination: "Divisi IT Pusat (Lt. 3)",
      notes: "Upgrade workstation tim engineering dan server room",
      operator: "staff",
      items: [
        { sku: "KMP-MON-001", qty: 6 },
        { sku: "KMP-SSD-003", qty: 12 },
        { sku: "KMP-RAM-004", qty: 10 },
        { sku: "AKS-MOU-001", qty: 8 },
        { sku: "AKS-KEY-002", qty: 6 },
        { sku: "AKS-HDM-003", qty: 12 }
      ]
    },
    {
      dateOffset: 33,
      type: "OUT",
      destination: "Cabang Bandung (Proyek Jaringan Baru)",
      notes: "Pengiriman perlengkapan instalasi jaringan intranet cabang",
      operator: "staff",
      items: [
        { sku: "NET-SWH-001", qty: 4 },
        { sku: "NET-RTR-002", qty: 4 },
        { sku: "NET-LAN-003", qty: 3 },
        { sku: "NET-CRJ-004", qty: 10 }
      ]
    },
    {
      dateOffset: 31,
      type: "OUT",
      destination: "Seluruh Divisi Kantor Pusat",
      notes: "Distribusi rutin bulanan kertas dan ATK operasional",
      operator: "staff",
      items: [
        { sku: "ATK-HVS-001", qty: 35 },
        { sku: "ATK-HVS-002", qty: 20 },
        { sku: "ATK-ORD-003", qty: 15 },
        { sku: "ATK-PEN-004", qty: 18 },
        { sku: "ATK-TNT-005", qty: 8 }
      ]
    },

    // === MINGGU 3: SALAH INPUT & REVERSAL OLEH ADMIN (27 - 25 hari lalu) ===
    {
      dateOffset: 27,
      type: "OUT",
      destination: "Cabang Surabaya (Salah Kirim)",
      notes: "Pengiriman salah surat jalan - jumlah tidak sesuai permintaan",
      operator: "staff",
      items: [
        { sku: "KMP-MON-001", qty: 5 },
        { sku: "AKS-FDS-006", qty: 20 }
      ],
      isReversed: true,
      reversalReason: "Salah cetak surat jalan cabang surabaya, dibatalkan dan dikembalikan ke stok fisik"
    },

    // === MINGGU 4: PENERIMAAN BATCH KEDUA (22 - 18 hari lalu) ===
    {
      dateOffset: 21,
      type: "IN",
      supplierName: "PT Mega Distribusi Komputer",
      notes: "Penerimaan monitor tambahan dan storage PO-2026-008",
      operator: "staff",
      items: [
        { sku: "KMP-MON-001", qty: 15, unitCost: 1350000 },
        { sku: "KMP-SSD-003", qty: 25, unitCost: 950000 },
        { sku: "AKS-WEB-004", qty: 15, unitCost: 210000 }
      ]
    },
    {
      dateOffset: 19,
      type: "OUT",
      destination: "Departemen Operasional Gudang & Ekspedisi",
      notes: "Pemakaian material packing harian minggu ke-3",
      operator: "staff",
      items: [
        { sku: "PCK-LAK-001", qty: 45 },
        { sku: "PCK-BBL-002", qty: 12 },
        { sku: "PCK-KRD-003", qty: 95 },
        { sku: "PCK-STR-004", qty: 8 }
      ]
    },

    // === MINGGU 5: STOCK OPNAME FISIK / ADJUSTMENT (14 - 10 hari lalu) ===
    {
      dateOffset: 14,
      type: "ADJUSTMENT",
      notes: "Penyesuaian stok opname bulanan: lakban dan box rusak basah saat hujan",
      operator: "admin",
      items: [
        { sku: "PCK-LAK-001", qty: -5 },
        { sku: "PCK-KRD-003", qty: -10 }
      ]
    },
    {
      dateOffset: 12,
      type: "OUT",
      destination: "Klien Eksternal PT Telko Solusindo",
      notes: "Penjualan paket infrastruktur switch dan kabel LAN",
      operator: "staff",
      items: [
        { sku: "NET-SWH-001", qty: 8 },
        { sku: "NET-RTR-002", qty: 10 },
        { sku: "NET-LAN-003", qty: 5 },
        { sku: "NET-CRJ-004", qty: 18 }
      ]
    },

    // === MINGGU 6: AKTIVITAS MINGGU LALU & HARI INI (7 hari lalu - hari ini) ===
    {
      dateOffset: 6,
      type: "OUT",
      destination: "Divisi Finance & HRD",
      notes: "Pengadaan monitor tambahan dan mouse wireless",
      operator: "staff",
      items: [
        { sku: "KMP-MON-001", qty: 12 },
        { sku: "AKS-MOU-001", qty: 25 },
        { sku: "AKS-KEY-002", qty: 12 },
        { sku: "AKS-HDS-005", qty: 14 }
      ]
    },
    {
      dateOffset: 4,
      type: "IN",
      supplierName: "CV Mitra Stationery Abadi",
      notes: "Restock darurat kertas HVS A4 & tinta hitam PO-2026-012",
      operator: "staff",
      items: [
        { sku: "ATK-HVS-001", qty: 50, unitCost: 46000 },
        { sku: "ATK-TNT-005", qty: 20, unitCost: 82000 }
      ]
    },
    {
      dateOffset: 3,
      type: "OUT",
      destination: "Training Center & Ruang Rapat Lt. 2",
      notes: "Pemasangan perangkat meeting webcam dan kabel HDMI",
      operator: "staff",
      items: [
        { sku: "AKS-WEB-004", qty: 8 },
        { sku: "AKS-HDM-003", qty: 15 },
        { sku: "AKS-FDS-006", qty: 30 }
      ]
    },
    {
      dateOffset: 2,
      type: "OUT",
      destination: "Gudang Distribusi Logistik Packing",
      notes: "Pemakaian rutin packing mingguan",
      operator: "staff",
      items: [
        { sku: "PCK-LAK-001", qty: 30 },
        { sku: "PCK-BBL-002", qty: 8 },
        { sku: "PCK-KRD-003", qty: 60 }
      ]
    },
    {
      dateOffset: 1,
      type: "OUT",
      destination: "Ruang Server Pusat & Cabang Solo",
      notes: "Pengiriman UPS backup server dan instalasi rak gudang arsip",
      operator: "staff",
      items: [
        { sku: "KMP-UPS-002", qty: 12 },
        { sku: "RAK-BES-001", qty: 8 }
      ]
    },
    {
      dateOffset: 0,
      type: "IN",
      supplierName: "PT Surya Hardware Pratama",
      notes: "Penerimaan pengiriman pagi ini flashdisk dan aksesoris PO-2026-015",
      operator: "staff",
      items: [
        { sku: "AKS-FDS-006", qty: 50, unitCost: 65000 },
        { sku: "AKS-MOU-001", qty: 30, unitCost: 75000 }
      ]
    }
  ];

  for (const scen of scenarios) {
    const trxDate = subDays(today, scen.dateOffset);
    const dateOnly = toDateOnly(trxDate);
    const seq = getNextSeq(scen.type, trxDate);
    const docNumber = formatDocNumber(scen.type, trxDate, seq);

    const creatorUser = scen.operator === "admin" ? users.admin : users.staff;
    const supId = scen.supplierName ? suppliers.get(scen.supplierName) : null;

    const itemsToCreate: any[] = [];

    for (const item of scen.items) {
      const prod = products.get(item.sku);
      if (!prod) continue;

      const currentStockBefore = prod.currentStock;
      let qtyChange = 0;

      if (scen.type === "IN") {
        qtyChange = Math.abs(item.qty);
      } else if (scen.type === "OUT") {
        qtyChange = -Math.abs(item.qty);
      } else if (scen.type === "ADJUSTMENT") {
        qtyChange = item.qty;
      }

      const currentStockAfter = currentStockBefore + qtyChange;
      prod.currentStock = currentStockAfter;

      await prisma.product.update({
        where: { id: prod.id },
        data: { currentStock: currentStockAfter }
      });

      itemsToCreate.push({
        productId: prod.id,
        quantityChange: qtyChange,
        stockBefore: currentStockBefore,
        stockAfter: currentStockAfter,
        unitCost: item.unitCost ? item.unitCost : prod.purchasePrice
      });
    }

    const createdTrx = await prisma.stockTransaction.create({
      data: {
        docNumber,
        type: scen.type,
        transactionDate: dateOnly,
        supplierId: supId,
        destination: scen.destination || null,
        notes: scen.notes,
        createdBy: creatorUser.id,
        createdAt: trxDate,
        items: {
          create: itemsToCreate
        }
      }
    });

    await prisma.documentSequence.upsert({
      where: {
        docType_seqDate: {
          docType: scen.type,
          seqDate: dateOnly
        }
      },
      update: { lastNumber: seq },
      create: {
        docType: scen.type,
        seqDate: dateOnly,
        lastNumber: seq
      }
    });

    if (scen.isReversed) {
      const revDate = new Date(trxDate);
      revDate.setHours(revDate.getHours() + 4);
      const revDateOnly = toDateOnly(revDate);
      const revSeq = getNextSeq("REVERSAL", revDate);
      const revDocNumber = formatDocNumber("REVERSAL", revDate, revSeq);

      const revItemsToCreate: any[] = [];
      for (const item of scen.items) {
        const prod = products.get(item.sku);
        const currentStockBefore = prod.currentStock;
        const qtyChange = Math.abs(item.qty);
        const currentStockAfter = currentStockBefore + qtyChange;

        prod.currentStock = currentStockAfter;
        await prisma.product.update({
          where: { id: prod.id },
          data: { currentStock: currentStockAfter }
        });

        revItemsToCreate.push({
          productId: prod.id,
          quantityChange: qtyChange,
          stockBefore: currentStockBefore,
          stockAfter: currentStockAfter,
          unitCost: prod.purchasePrice
        });
      }

      await prisma.stockTransaction.create({
        data: {
          docNumber: revDocNumber,
          type: "REVERSAL",
          transactionDate: revDateOnly,
          reversalOfId: createdTrx.id,
          reason: scen.reversalReason || "Pembatalan transaksi dokumen salah input",
          notes: `Pembatalan atas dokumen ${createdTrx.docNumber}`,
          createdBy: users.admin.id,
          createdAt: revDate,
          items: {
            create: revItemsToCreate
          }
        }
      });

      await prisma.documentSequence.upsert({
        where: {
          docType_seqDate: {
            docType: "REVERSAL",
            seqDate: revDateOnly
          }
        },
        update: { lastNumber: revSeq },
        create: {
          docType: "REVERSAL",
          seqDate: revDateOnly,
          lastNumber: revSeq
        }
      });
    }
  }

  console.log(" Selesai mensimulasikan seluruh rangkaian transaksi riil.");
}

export async function seedHistoricalData(
  prisma: PrismaClient,
  users?: { admin: any; staff: any; manager: any }
): Promise<void> {
  const resolvedUsers = users ?? (await seedDefaultUsers(prisma));
  const categories = await seedCategories(prisma);
  const suppliers = await seedSuppliers(prisma);
  const products = await seedProducts(prisma, categories);
  await simulateTransactions(prisma, resolvedUsers, suppliers, products);
}

export async function runIdempotentSeed(
  prisma: PrismaClient
): Promise<{ seededHistory: boolean }> {
  const users = await seedDefaultUsers(prisma);
  const [productCount, transactionCount] = await Promise.all([
    prisma.product.count(),
    prisma.stockTransaction.count()
  ]);

  if (productCount > 0 || transactionCount > 0) {
    console.log(
      ` Data inventori sudah ada (${productCount} produk, ${transactionCount} transaksi). Simulasi seed dilewati.`
    );
    return { seededHistory: false };
  }

  await seedHistoricalData(prisma, users);
  return { seededHistory: true };
}
