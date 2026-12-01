import { Prisma, TransactionType } from "@prisma/client";
import { Response } from "express";
import PDFDocument from "pdfkit";
import { prisma } from "../config/prisma.js";

export interface StockReportFilter {
  categoryId?: string;
  stockStatus?: "all" | "low" | "out";
  includeInactive?: boolean;
  page?: number;
  limit?: number;
}

export interface TransactionReportFilter {
  dateFrom?: string;
  dateTo?: string;
  type?: TransactionType;
  productId?: string;
  supplierId?: string;
  page?: number;
  limit?: number;
}

// Sanitasi CSV Injection (R-S7): Sel yang diawali '=', '+', '-', '@' diawali kutip tunggal
const sanitizeCsvCell = (val: any): string => {
  if (val === null || val === undefined) return '""';
  let str = String(val).trim();
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  // Escape kutip ganda
  return `"${str.replace(/"/g, '""')}"`;
};

export class ReportService {
  /**
   * DATA LAPORAN STOK
   */
  static async getStockReport(filter: StockReportFilter) {
    const where: Prisma.ProductWhereInput = {};

    if (!filter.includeInactive) {
      where.isActive = true;
    }

    if (filter.categoryId) {
      where.categoryId = BigInt(filter.categoryId);
    }

    if (filter.stockStatus === "out") {
      where.currentStock = 0;
    }

    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const skip = (page - 1) * limit;

    let [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
        include: {
          category: { select: { name: true } }
        }
      })
    ]);

    if (filter.stockStatus === "low") {
      products = products.filter((p) => p.minStock > 0 && p.currentStock <= p.minStock);
    }

    let totalStock = 0;
    let totalValue = 0;

    const data = products.map((p) => {
      const priceNum = Number(p.purchasePrice);
      const val = p.currentStock * priceNum;
      totalStock += p.currentStock;
      totalValue += val;

      let status = "Normal";
      if (p.currentStock === 0) status = "Habis";
      else if (p.minStock > 0 && p.currentStock <= p.minStock) status = "Stok Rendah";

      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category.name,
        unit: p.unit,
        currentStock: p.currentStock,
        minStock: p.minStock,
        status,
        purchasePrice: priceNum,
        stockValue: val,
        isActive: p.isActive
      };
    });

    return {
      data,
      summary: {
        totalItems: total,
        totalStock,
        totalValue
      },
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * DATA LAPORAN RIWAYAT TRANSAKSI (FLAT ITEMS)
   */
  static async getTransactionReport(filter: TransactionReportFilter) {
    const where: Prisma.StockTransactionItemWhereInput = {};

    if (filter.productId) {
      where.productId = BigInt(filter.productId);
    }

    if (filter.type || filter.dateFrom || filter.dateTo || filter.supplierId) {
      where.transaction = {};
      if (filter.type) {
        where.transaction.type = filter.type;
      }
      if (filter.supplierId) {
        where.transaction.supplierId = BigInt(filter.supplierId);
      }
      if (filter.dateFrom || filter.dateTo) {
        where.transaction.transactionDate = {};
        if (filter.dateFrom) where.transaction.transactionDate.gte = new Date(filter.dateFrom);
        if (filter.dateTo) where.transaction.transactionDate.lte = new Date(filter.dateTo);
      }
    }

    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      prisma.stockTransactionItem.count({ where }),
      prisma.stockTransactionItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "desc" },
        include: {
          product: { select: { sku: true, name: true, unit: true } },
          transaction: {
            include: {
              supplier: { select: { name: true } },
              creator: { select: { name: true } }
            }
          }
        }
      })
    ]);

    let totalIn = 0;
    let totalOut = 0;

    const data = items.map((i) => {
      if (i.quantityChange > 0) totalIn += i.quantityChange;
      else totalOut += Math.abs(i.quantityChange);

      return {
        id: i.id,
        date: i.transaction.transactionDate.toISOString().split("T")[0],
        docNumber: i.transaction.docNumber,
        type: i.transaction.type,
        sku: i.product.sku,
        productName: i.product.name,
        unit: i.product.unit,
        quantityChange: i.quantityChange,
        stockBefore: i.stockBefore,
        stockAfter: i.stockAfter,
        partner: i.transaction.supplier?.name || i.transaction.destination || i.transaction.reason || "-",
        createdBy: i.transaction.creator.name
      };
    });

    return {
      data,
      summary: {
        totalIn,
        totalOut
      },
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * EXPORT LAPORAN STOK KE CSV
   */
  static async exportStockCsv(res: Response, filter: StockReportFilter) {
    const report = await this.getStockReport({ ...filter, page: 1, limit: 10000 });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="laporan-stok.csv"');

    // UTF-8 BOM untuk Microsoft Excel
    res.write("\uFEFF");

    // CSV Header
    res.write(
      ["SKU", "Nama Produk", "Kategori", "Satuan", "Stok Terkini", "Stok Minimum", "Status", "Harga Beli (Rp)", "Total Nilai Persediaan (Rp)"]
        .map(sanitizeCsvCell)
        .join(",") + "\r\n"
    );

    // CSV Rows
    for (const item of report.data) {
      res.write(
        [
          item.sku,
          item.name,
          item.category,
          item.unit,
          item.currentStock,
          item.minStock,
          item.status,
          item.purchasePrice,
          item.stockValue
        ]
          .map(sanitizeCsvCell)
          .join(",") + "\r\n"
      );
    }

    res.end();
  }

  /**
   * EXPORT LAPORAN RIWAYAT TRANSAKSI KE CSV
   */
  static async exportTransactionCsv(res: Response, filter: TransactionReportFilter) {
    const report = await this.getTransactionReport({ ...filter, page: 1, limit: 10000 });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="laporan-transaksi-stok.csv"');

    res.write("\uFEFF");

    res.write(
      ["Tanggal", "No. Dokumen", "Jenis", "SKU", "Nama Produk", "Satuan", "Perubahan", "Stok Sebelum", "Stok Sesudah", "Rekanan / Tujuan", "Petugas"]
        .map(sanitizeCsvCell)
        .join(",") + "\r\n"
    );

    for (const item of report.data) {
      res.write(
        [
          item.date,
          item.docNumber,
          item.type,
          item.sku,
          item.productName,
          item.unit,
          item.quantityChange,
          item.stockBefore,
          item.stockAfter,
          item.partner,
          item.createdBy
        ]
          .map(sanitizeCsvCell)
          .join(",") + "\r\n"
      );
    }

    res.end();
  }

  /**
   * EXPORT LAPORAN STOK KE PDF
   */
  static async exportStockPdf(res: Response, filter: StockReportFilter) {
    const report = await this.getStockReport({ ...filter, page: 1, limit: 10000 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="laporan-stok.pdf"');

    const doc = new PDFDocument({ margin: 30, size: "A4" });
    doc.pipe(res);

    // Header Dokumen
    doc.fontSize(16).text("LAPORAN PERSEDIAAN STOK BARANG", { align: "center" });
    doc.fontSize(10).text(`Tanggal Cetak: ${new Date().toLocaleDateString("id-ID")}`, { align: "center" });
    doc.moveDown();

    doc.fontSize(10).text(`Total Produk: ${report.summary.totalItems} | Total Stok Fisik: ${report.summary.totalStock} unit | Total Nilai: Rp ${report.summary.totalValue.toLocaleString("id-ID")}`);
    doc.moveDown();

    // Table Header
    doc.fontSize(9).font("Helvetica-Bold");
    doc.text("SKU", 30, doc.y, { width: 90, continued: true });
    doc.text("Nama Produk", { width: 180, continued: true });
    doc.text("Kategori", { width: 90, continued: true });
    doc.text("Stok", { width: 50, continued: true });
    doc.text("Status", { width: 70, continued: true });
    doc.text("Nilai (Rp)", { width: 70 });
    doc.font("Helvetica").fontSize(8);
    doc.moveDown(0.5);

    // Rows
    for (const item of report.data) {
      if (doc.y > 750) doc.addPage();
      doc.text(item.sku, 30, doc.y, { width: 90, continued: true });
      doc.text(item.name.substring(0, 30), { width: 180, continued: true });
      doc.text(item.category.substring(0, 15), { width: 90, continued: true });
      doc.text(`${item.currentStock} ${item.unit}`, { width: 50, continued: true });
      doc.text(item.status, { width: 70, continued: true });
      doc.text(item.stockValue.toLocaleString("id-ID"), { width: 70 });
      doc.moveDown(0.3);
    }

    doc.end();
  }

  /**
   * EXPORT LAPORAN RIWAYAT TRANSAKSI KE PDF
   */
  static async exportTransactionPdf(res: Response, filter: TransactionReportFilter) {
    const report = await this.getTransactionReport({ ...filter, page: 1, limit: 10000 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="laporan-riwayat-transaksi.pdf"');

    const doc = new PDFDocument({ margin: 30, size: "A4", layout: "landscape" });
    doc.pipe(res);

    doc.fontSize(16).text("LAPORAN RIWAYAT MUTASI TRANSAKSI STOK", { align: "center" });
    doc.fontSize(10).text(`Tanggal Cetak: ${new Date().toLocaleDateString("id-ID")}`, { align: "center" });
    doc.moveDown();

    doc.fontSize(9).font("Helvetica-Bold");
    doc.text("Tanggal", 30, doc.y, { width: 70, continued: true });
    doc.text("No. Dokumen", { width: 110, continued: true });
    doc.text("Tipe", { width: 60, continued: true });
    doc.text("Nama Produk", { width: 180, continued: true });
    doc.text("Qty", { width: 50, continued: true });
    doc.text("Sebelum", { width: 50, continued: true });
    doc.text("Sesudah", { width: 50, continued: true });
    doc.text("Rekanan / Keterangan", { width: 130, continued: true });
    doc.text("Petugas", { width: 80 });
    doc.font("Helvetica").fontSize(8);
    doc.moveDown(0.5);

    for (const item of report.data) {
      if (doc.y > 520) doc.addPage();
      doc.text(item.date, 30, doc.y, { width: 70, continued: true });
      doc.text(item.docNumber, { width: 110, continued: true });
      doc.text(item.type, { width: 60, continued: true });
      doc.text(item.productName.substring(0, 30), { width: 180, continued: true });
      doc.text(String(item.quantityChange), { width: 50, continued: true });
      doc.text(String(item.stockBefore), { width: 50, continued: true });
      doc.text(String(item.stockAfter), { width: 50, continued: true });
      doc.text(item.partner.substring(0, 20), { width: 130, continued: true });
      doc.text(item.createdBy.substring(0, 15), { width: 80 });
      doc.moveDown(0.3);
    }

    doc.end();
  }
}

