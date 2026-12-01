import { prisma } from "../config/prisma.js";

/**
 * Script Audit Konsistensi Buku Besar Persediaan (Ledger vs Stock Balance)
 * Memverifikasi Success Metric SM1:
 * products.current_stock HARUS sama persis dengan SUM(stock_transaction_items.quantity_change)
 */
async function runAudit() {
  console.log("====================================================");
  console.log("  INVENTORY CONSISTENCY AUDIT (SM1 VERIFICATION)   ");
  console.log("====================================================");

  const products = await prisma.product.findMany({
    include: {
      items: true
    }
  });

  let hasDiscrepancy = false;

  console.log(`Menemukan ${products.length} produk untuk diaudit:\n`);

  for (const prod of products) {
    const ledgerSum = prod.items.reduce((sum, item) => sum + item.quantityChange, 0);
    const currentStock = prod.currentStock;
    const diff = currentStock - ledgerSum;

    const isMatch = diff === 0;

    console.log(`[${isMatch ? "OK" : "MISMATCH"}] SKU: ${prod.sku} | Nama: ${prod.name}`);
    console.log(`     - Saldo Produk (current_stock): ${currentStock}`);
    console.log(`     - Total Mutasi Ledger (SUM):   ${ledgerSum}`);
    console.log(`     - Selisih (Discrepancy):        ${diff}\n`);

    if (!isMatch) {
      hasDiscrepancy = true;
    }
  }

  if (hasDiscrepancy) {
    console.error("❌ AUDIT GAGAL: Ditemukan inkonsistensi antara saldo stok dan ledger transaksi!");
    process.exit(1);
  } else {
    console.log("====================================================");
    console.log("✅ AUDIT SUKSES: 100% Saldo Produk Konsisten dengan Ledger!");
    console.log("====================================================");
  }
}

runAudit()
  .catch((e) => {
    console.error("Error during audit execution:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

