import { TransactionType } from "@prisma/client";
import { prisma } from "../config/prisma.js";

export class DashboardService {
  static async getSummary(days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const [
      totalProducts,
      totalCategories,
      totalSuppliers,
      productsWithStock,
      recentItems
    ] = await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.category.count(),
      prisma.supplier.count({ where: { isActive: true } }),
      prisma.product.findMany({
        where: { isActive: true },
        select: { currentStock: true, purchasePrice: true }
      }),
      prisma.stockTransactionItem.findMany({
        where: {
          transaction: {
            transactionDate: { gte: startDate }
          }
        },
        select: {
          quantityChange: true,
          transaction: {
            select: { type: true }
          }
        }
      })
    ]);

    // Total stok & Nilai persediaan
    let totalStock = 0;
    let inventoryValue = 0;
    for (const p of productsWithStock) {
      totalStock += p.currentStock;
      inventoryValue += p.currentStock * Number(p.purchasePrice);
    }

    // Total In dan Out dalam periode
    let stockInQty = 0;
    let stockOutQty = 0;
    for (const item of recentItems) {
      if (item.transaction.type === TransactionType.IN) {
        stockInQty += item.quantityChange;
      } else if (item.transaction.type === TransactionType.OUT) {
        stockOutQty += Math.abs(item.quantityChange);
      }
    }

    return {
      totalProducts,
      totalCategories,
      totalSuppliers,
      totalStock,
      inventoryValue,
      stockInQty,
      stockOutQty,
      periodDays: days
    };
  }

  static async getTransactionChart(days = 30) {
    const safeDays = [7, 30, 90].includes(days) ? days : 30;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (safeDays - 1));
    startDate.setHours(0, 0, 0, 0);

    // Ambil transaksi dalam rentang tanggal
    const items = await prisma.stockTransactionItem.findMany({
      where: {
        transaction: {
          transactionDate: { gte: startDate },
          type: { in: [TransactionType.IN, TransactionType.OUT] }
        }
      },
      select: {
        quantityChange: true,
        transaction: {
          select: {
            type: true,
            transactionDate: true
          }
        }
      }
    });

    // Buat map tanggal -> { in, out }
    const chartMap = new Map<string, { date: string; stockIn: number; stockOut: number }>();

    for (let i = 0; i < safeDays; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split("T")[0];
      chartMap.set(dateStr, { date: dateStr, stockIn: 0, stockOut: 0 });
    }

    for (const item of items) {
      const dateStr = item.transaction.transactionDate.toISOString().split("T")[0];
      const entry = chartMap.get(dateStr);
      if (entry) {
        if (item.transaction.type === TransactionType.IN) {
          entry.stockIn += item.quantityChange;
        } else if (item.transaction.type === TransactionType.OUT) {
          entry.stockOut += Math.abs(item.quantityChange);
        }
      }
    }

    return Array.from(chartMap.values());
  }

  static async getLowStockProducts(limit = 10) {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        minStock: { gt: 0 }
      },
      include: {
        category: { select: { id: true, name: true } }
      }
    });

    // Filter di memory: currentStock <= minStock
    const lowStock = products
      .filter((p) => p.currentStock <= p.minStock)
      .sort((a, b) => a.currentStock - b.currentStock)
      .slice(0, limit);

    return lowStock.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      categoryName: p.category.name,
      unit: p.unit,
      currentStock: p.currentStock,
      minStock: p.minStock,
      isOutOfStock: p.currentStock === 0
    }));
  }
}

