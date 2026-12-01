import { Prisma, TransactionType } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/apiError.js";
import { DocumentSequenceService } from "../utils/documentSequence.js";

export interface TransactionFilter {
  page?: number;
  limit?: number;
  type?: TransactionType;
  dateFrom?: string;
  dateTo?: string;
  productId?: string;
  supplierId?: string;
  search?: string;
}

export class StockTransactionService {
  /**
   * PENCATATAN BARANG MASUK (STOCK IN)
   */
  static async createStockIn(
    userId: string,
    data: {
      supplierId: string;
      transactionDate: Date;
      notes?: string;
      items: Array<{ productId: string; quantity: number; unitCost?: number }>;
    }
  ) {
    const supplierIdBig = BigInt(data.supplierId);
    const supplier = await prisma.supplier.findUnique({ where: { id: supplierIdBig } });

    if (!supplier) {
      throw ApiError.notFound("Supplier tidak ditemukan");
    }

    if (!supplier.isActive) {
      throw ApiError.unprocessableEntity(
        "Tidak dapat melakukan transaksi dengan supplier yang telah dinonaktifkan",
        "INACTIVE_SUPPLIER"
      );
    }

    return prisma.$transaction(async (tx) => {
      const docNumber = await DocumentSequenceService.generateDocNumber(
        tx,
        TransactionType.IN,
        data.transactionDate
      );

      // Urutkan product ID untuk konsistensi locking (mencegah deadlock)
      const productIds = data.items.map((i) => BigInt(i.productId)).sort();
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      if (products.length !== productIds.length) {
        throw ApiError.notFound("Satu atau lebih produk tidak ditemukan");
      }

      const productMap = new Map(products.map((p) => [p.id.toString(), p]));

      // Validasi semua produk aktif
      for (const item of data.items) {
        const prod = productMap.get(item.productId.toString());
        if (!prod || !prod.isActive) {
          throw ApiError.unprocessableEntity(
            `Produk '${prod?.name || item.productId}' sedang tidak aktif dan tidak dapat ditransaksikan`,
            "INACTIVE_PRODUCT"
          );
        }
      }

      // Buat Header Transaksi
      const transaction = await tx.stockTransaction.create({
        data: {
          docNumber,
          type: TransactionType.IN,
          transactionDate: data.transactionDate,
          supplierId: supplierIdBig,
          notes: data.notes?.trim() || null,
          createdBy: BigInt(userId)
        }
      });

      // Proses setiap item & update current_stock
      const createdItems = [];
      for (const item of data.items) {
        const prod = productMap.get(item.productId.toString())!;
        const stockBefore = prod.currentStock;
        const stockAfter = stockBefore + item.quantity;
        const unitCost = item.unitCost !== undefined ? item.unitCost : prod.purchasePrice;

        // Update stok produk
        await tx.product.update({
          where: { id: prod.id },
          data: { currentStock: stockAfter }
        });

        // Catat baris ledger
        const transactionItem = await tx.stockTransactionItem.create({
          data: {
            transactionId: transaction.id,
            productId: prod.id,
            quantityChange: item.quantity,
            stockBefore,
            stockAfter,
            unitCost
          }
        });

        createdItems.push(transactionItem);
      }

      return {
        ...transaction,
        items: createdItems
      };
    });
  }

  /**
   * PENCATATAN BARANG KELUAR (STOCK OUT)
   */
  static async createStockOut(
    userId: string,
    data: {
      destination: string;
      transactionDate: Date;
      notes?: string;
      items: Array<{ productId: string; quantity: number }>;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const docNumber = await DocumentSequenceService.generateDocNumber(
        tx,
        TransactionType.OUT,
        data.transactionDate
      );

      // Urutkan ID produk untuk mencegah deadlock
      const productIds = data.items.map((i) => BigInt(i.productId)).sort();
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      if (products.length !== productIds.length) {
        throw ApiError.notFound("Satu atau lebih produk tidak ditemukan");
      }

      const productMap = new Map(products.map((p) => [p.id.toString(), p]));

      // Validasi kecukupan stok (BR-002, BR-004)
      const insufficientStockErrors: Array<{ productId: string; name: string; available: number; requested: number }> = [];

      for (const item of data.items) {
        const prod = productMap.get(item.productId.toString())!;
        if (!prod.isActive) {
          throw ApiError.unprocessableEntity(
            `Produk '${prod.name}' sedang tidak aktif dan tidak dapat dikeluarkan`,
            "INACTIVE_PRODUCT"
          );
        }

        if (prod.currentStock < item.quantity) {
          insufficientStockErrors.push({
            productId: prod.id.toString(),
            name: prod.name,
            available: prod.currentStock,
            requested: item.quantity
          });
        }
      }

      if (insufficientStockErrors.length > 0) {
        const firstError = insufficientStockErrors[0];
        throw ApiError.unprocessableEntity(
          `Stok '${firstError.name}' tidak mencukupi. Tersedia: ${firstError.available}, diminta: ${firstError.requested}`,
          "INSUFFICIENT_STOCK",
          insufficientStockErrors.map((e) => ({
            field: `product_${e.productId}`,
            message: `Stok ${e.name} tidak cukup (sisa: ${e.available}, diminta: ${e.requested})`
          }))
        );
      }

      // Buat Header Transaksi
      const transaction = await tx.stockTransaction.create({
        data: {
          docNumber,
          type: TransactionType.OUT,
          transactionDate: data.transactionDate,
          destination: data.destination.trim(),
          notes: data.notes?.trim() || null,
          createdBy: BigInt(userId)
        }
      });

      // Proses pengurangan stok & pencatatan ledger
      const createdItems = [];
      for (const item of data.items) {
        const prod = productMap.get(item.productId.toString())!;
        const stockBefore = prod.currentStock;
        const stockAfter = stockBefore - item.quantity;

        await tx.product.update({
          where: { id: prod.id },
          data: { currentStock: stockAfter }
        });

        const transactionItem = await tx.stockTransactionItem.create({
          data: {
            transactionId: transaction.id,
            productId: prod.id,
            quantityChange: -item.quantity, // Minus untuk stock out
            stockBefore,
            stockAfter,
            unitCost: prod.purchasePrice
          }
        });

        createdItems.push(transactionItem);
      }

      return {
        ...transaction,
        items: createdItems
      };
    });
  }

  /**
   * PENYESUAIAN STOK (STOCK ADJUSTMENT)
   */
  static async createAdjustment(
    userId: string,
    data: {
      reason: string;
      transactionDate: Date;
      notes?: string;
      items: Array<{ productId: string; quantityChange: number }>;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const docNumber = await DocumentSequenceService.generateDocNumber(
        tx,
        TransactionType.ADJUSTMENT,
        data.transactionDate
      );

      const productIds = data.items.map((i) => BigInt(i.productId)).sort();
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      if (products.length !== productIds.length) {
        throw ApiError.notFound("Satu atau lebih produk tidak ditemukan");
      }

      const productMap = new Map(products.map((p) => [p.id.toString(), p]));

      // Pastikan perubahan negatif tidak membuat stok akhir < 0
      for (const item of data.items) {
        const prod = productMap.get(item.productId.toString())!;
        const finalStock = prod.currentStock + item.quantityChange;
        if (finalStock < 0) {
          throw ApiError.unprocessableEntity(
            `Penyesuaian stok untuk '${prod.name}' membuat stok menjadi negatif (${finalStock}). Penyesuaian ditolak.`,
            "NEGATIVE_STOCK_NOT_ALLOWED"
          );
        }
      }

      const transaction = await tx.stockTransaction.create({
        data: {
          docNumber,
          type: TransactionType.ADJUSTMENT,
          transactionDate: data.transactionDate,
          reason: data.reason.trim(),
          notes: data.notes?.trim() || null,
          createdBy: BigInt(userId)
        }
      });

      const createdItems = [];
      for (const item of data.items) {
        const prod = productMap.get(item.productId.toString())!;
        const stockBefore = prod.currentStock;
        const stockAfter = stockBefore + item.quantityChange;

        await tx.product.update({
          where: { id: prod.id },
          data: { currentStock: stockAfter }
        });

        const transactionItem = await tx.stockTransactionItem.create({
          data: {
            transactionId: transaction.id,
            productId: prod.id,
            quantityChange: item.quantityChange,
            stockBefore,
            stockAfter,
            unitCost: prod.purchasePrice
          }
        });

        createdItems.push(transactionItem);
      }

      return {
        ...transaction,
        items: createdItems
      };
    });
  }

  /**
   * PEMBATALAN TRANSAKSI (REVERSAL) - KHUSUS ADMIN
   */
  static async reverseTransaction(userId: string, targetTransactionId: string, reason: string) {
    const targetIdBig = BigInt(targetTransactionId);

    const original = await prisma.stockTransaction.findUnique({
      where: { id: targetIdBig },
      include: {
        items: true,
        reversedBy: true
      }
    });

    if (!original) {
      throw ApiError.notFound("Transaksi yang akan dibatalkan tidak ditemukan");
    }

    if (original.type !== TransactionType.IN && original.type !== TransactionType.OUT) {
      throw ApiError.unprocessableEntity(
        "Hanya transaksi Barang Masuk (IN) atau Barang Keluar (OUT) yang dapat dibatalkan melalui Reversal",
        "INVALID_TRANSACTION_TYPE_FOR_REVERSAL"
      );
    }

    if (original.reversedBy) {
      throw ApiError.unprocessableEntity(
        `Transaksi ini sudah pernah dibatalkan sebelumnya oleh dokumen ${original.reversedBy.docNumber}`,
        "ALREADY_REVERSED"
      );
    }

    return prisma.$transaction(async (tx) => {
      const docNumber = await DocumentSequenceService.generateDocNumber(
        tx,
        TransactionType.REVERSAL,
        new Date()
      );

      // Ambil produk dan validasi pembalikan stok tidak membuat stok < 0
      const productIds = original.items.map((i) => i.productId).sort();
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      const productMap = new Map(products.map((p) => [p.id.toString(), p]));

      // Hitung perubahan pembalik (kebalikan dari perubahan asal)
      for (const item of original.items) {
        const prod = productMap.get(item.productId.toString())!;
        const invertedChange = -item.quantityChange;
        const simulatedStockAfter = prod.currentStock + invertedChange;

        if (simulatedStockAfter < 0) {
          throw ApiError.unprocessableEntity(
            `Pembatalan transaksi tidak dapat diproses karena stok '${prod.name}' akan bernilai negatif (${simulatedStockAfter}) akibat barang sudah keluar. Silakan gunakan Stock Adjustment sebagai alternatif.`,
            "REVERSAL_CAUSES_NEGATIVE_STOCK"
          );
        }
      }

      // Buat dokumen REVERSAL
      const reversalTransaction = await tx.stockTransaction.create({
        data: {
          docNumber,
          type: TransactionType.REVERSAL,
          transactionDate: new Date(),
          reason: reason.trim(),
          reversalOfId: original.id,
          createdBy: BigInt(userId)
        }
      });

      const reversalItems = [];
      for (const item of original.items) {
        const prod = productMap.get(item.productId.toString())!;
        const invertedChange = -item.quantityChange;
        const stockBefore = prod.currentStock;
        const stockAfter = stockBefore + invertedChange;

        await tx.product.update({
          where: { id: prod.id },
          data: { currentStock: stockAfter }
        });

        const revItem = await tx.stockTransactionItem.create({
          data: {
            transactionId: reversalTransaction.id,
            productId: prod.id,
            quantityChange: invertedChange,
            stockBefore,
            stockAfter,
            unitCost: item.unitCost
          }
        });

        reversalItems.push(revItem);
      }

      return {
        reversal: {
          ...reversalTransaction,
          items: reversalItems
        },
        originalDocNumber: original.docNumber
      };
    });
  }

  /**
   * DAFTAR RIWAYAT TRANSAKSI (LIST)
   */
  static async listTransactions(filter: TransactionFilter) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.StockTransactionWhereInput = {};

    if (filter.type) {
      where.type = filter.type;
    }

    if (filter.supplierId) {
      where.supplierId = BigInt(filter.supplierId);
    }

    if (filter.productId) {
      where.items = {
        some: { productId: BigInt(filter.productId) }
      };
    }

    if (filter.dateFrom || filter.dateTo) {
      where.transactionDate = {};
      if (filter.dateFrom) {
        where.transactionDate.gte = new Date(filter.dateFrom);
      }
      if (filter.dateTo) {
        where.transactionDate.lte = new Date(filter.dateTo);
      }
    }

    if (filter.search) {
      where.OR = [
        { docNumber: { contains: filter.search, mode: "insensitive" } },
        { destination: { contains: filter.search, mode: "insensitive" } },
        { reason: { contains: filter.search, mode: "insensitive" } }
      ];
    }

    const [total, transactions] = await Promise.all([
      prisma.stockTransaction.count({ where }),
      prisma.stockTransaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ transactionDate: "desc" }, { id: "desc" }],
        include: {
          supplier: { select: { id: true, name: true } },
          creator: { select: { id: true, name: true } },
          reversedBy: { select: { id: true, docNumber: true } },
          reversalOf: { select: { id: true, docNumber: true } },
          _count: { select: { items: true } }
        }
      })
    ]);

    const formatted = transactions.map((t) => ({
      id: t.id,
      docNumber: t.docNumber,
      type: t.type,
      transactionDate: t.transactionDate,
      partner: t.supplier?.name || t.destination || t.reason || "-",
      itemCount: t._count.items,
      createdBy: t.creator.name,
      isReversed: !!t.reversedBy,
      reversalDocNumber: t.reversedBy?.docNumber || null,
      reversalOfDocNumber: t.reversalOf?.docNumber || null,
      createdAt: t.createdAt
    }));

    return {
      transactions: formatted,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * DETAIL DOKUMEN TRANSAKSI
   */
  static async getTransactionById(id: string) {
    const transaction = await prisma.stockTransaction.findUnique({
      where: { id: BigInt(id) },
      include: {
        supplier: { select: { id: true, name: true, contactPerson: true, phone: true } },
        creator: { select: { id: true, name: true, email: true, role: true } },
        reversedBy: { select: { id: true, docNumber: true, createdAt: true } },
        reversalOf: { select: { id: true, docNumber: true, createdAt: true } },
        items: {
          include: {
            product: {
              select: { id: true, sku: true, name: true, unit: true }
            }
          }
        }
      }
    });

    if (!transaction) {
      throw ApiError.notFound("Dokumen transaksi tidak ditemukan");
    }

    return {
      id: transaction.id,
      docNumber: transaction.docNumber,
      type: transaction.type,
      transactionDate: transaction.transactionDate,
      supplier: transaction.supplier,
      destination: transaction.destination,
      reason: transaction.reason,
      notes: transaction.notes,
      creator: transaction.creator,
      isReversed: !!transaction.reversedBy,
      reversedBy: transaction.reversedBy,
      reversalOf: transaction.reversalOf,
      createdAt: transaction.createdAt,
      items: transaction.items.map((i) => ({
        id: i.id,
        productId: i.productId,
        productSku: i.product.sku,
        productName: i.product.name,
        unit: i.product.unit,
        quantityChange: i.quantityChange,
        stockBefore: i.stockBefore,
        stockAfter: i.stockAfter,
        unitCost: i.unitCost
      }))
    };
  }
}

