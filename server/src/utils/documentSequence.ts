import { Prisma, TransactionType } from "@prisma/client";

export class DocumentSequenceService {
  /**
   * Menghasilkan nomor dokumen unik berurutan per hari per jenis transaksi
   * Format: PREFIX-YYYYMMDD-0001
   * Contoh: IN-20261103-0001, OUT-20261103-0001
   */
  static async generateDocNumber(
    tx: Prisma.TransactionClient,
    type: TransactionType,
    date = new Date()
  ): Promise<string> {
    const prefixes: Record<TransactionType, string> = {
      IN: "IN",
      OUT: "OUT",
      ADJUSTMENT: "ADJ",
      REVERSAL: "REV"
    };

    const prefix = prefixes[type];

    // Format YYYYMMDD
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const dateStr = `${yyyy}${mm}${dd}`;

    // Target tanggal tanpa jam (00:00:00 UTC) untuk seq_date
    const seqDate = new Date(Date.UTC(yyyy, date.getMonth(), date.getDate()));

    // Pessimistic upsert/lock pada document_sequences
    const seq = await tx.documentSequence.upsert({
      where: {
        docType_seqDate: {
          docType: type,
          seqDate
        }
      },
      update: {
        lastNumber: { increment: 1 }
      },
      create: {
        docType: type,
        seqDate,
        lastNumber: 1
      }
    });

    const sequenceFormatted = String(seq.lastNumber).padStart(4, "0");
    return `${prefix}-${dateStr}-${sequenceFormatted}`;
  }
}

