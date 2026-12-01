import { describe, it, expect, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { runIdempotentSeed } from "../../prisma/seedHistorical.js";

function createMockPrisma(options: {
  productCount: number;
  transactionCount: number;
  existingUsers?: boolean;
}) {
  let idCounter = 1n;
  const nextId = () => idCounter++;

  const mockUsers = {
    "admin@ims.local": { id: 1n, email: "admin@ims.local", role: "ADMIN" },
    "staff@ims.local": { id: 2n, email: "staff@ims.local", role: "STAFF" },
    "manager@ims.local": { id: 3n, email: "manager@ims.local", role: "MANAGER" }
  } as Record<string, any>;

  const prisma = {
    user: {
      findUnique: vi.fn(async ({ where }: any) =>
        options.existingUsers ? mockUsers[where.email] ?? null : null
      ),
      create: vi.fn(async ({ data }: any) => ({
        id: nextId(),
        ...data
      }))
    },
    product: {
      count: vi.fn(async () => options.productCount),
      create: vi.fn(async ({ data }: any) => ({
        id: nextId(),
        ...data
      })),
      update: vi.fn(async ({ where, data }: any) => ({
        id: where.id,
        ...data
      }))
    },
    stockTransaction: {
      count: vi.fn(async () => options.transactionCount),
      create: vi.fn(async ({ data }: any) => ({
        id: nextId(),
        ...data
      }))
    },
    category: {
      create: vi.fn(async ({ data }: any) => ({
        id: nextId(),
        ...data
      }))
    },
    supplier: {
      create: vi.fn(async ({ data }: any) => ({
        id: nextId(),
        ...data
      }))
    },
    documentSequence: {
      upsert: vi.fn(async () => ({}))
    }
  };

  return prisma as unknown as PrismaClient;
}

describe("Idempotent Historical Seed", () => {
  it("skips historical seeding when products already exist", async () => {
    const prisma = createMockPrisma({ productCount: 5, transactionCount: 0, existingUsers: true });

    const result = await runIdempotentSeed(prisma);

    expect(result).toEqual({ seededHistory: false });
    expect((prisma as any).category.create).not.toHaveBeenCalled();
    expect((prisma as any).product.create).not.toHaveBeenCalled();
    expect((prisma as any).stockTransaction.create).not.toHaveBeenCalled();
  });

  it("skips historical seeding when stock transactions already exist", async () => {
    const prisma = createMockPrisma({ productCount: 0, transactionCount: 3, existingUsers: true });

    const result = await runIdempotentSeed(prisma);

    expect(result).toEqual({ seededHistory: false });
    expect((prisma as any).product.create).not.toHaveBeenCalled();
    expect((prisma as any).stockTransaction.create).not.toHaveBeenCalled();
  });

  it("seeds full history when database has 0 products and 0 transactions even if users already exist", async () => {
    const prisma = createMockPrisma({ productCount: 0, transactionCount: 0, existingUsers: true });

    const result = await runIdempotentSeed(prisma);

    expect(result).toEqual({ seededHistory: true });
    expect((prisma as any).user.create).not.toHaveBeenCalled();
    expect((prisma as any).category.create).toHaveBeenCalledTimes(6);
    expect((prisma as any).supplier.create).toHaveBeenCalledTimes(6);
    expect((prisma as any).product.create).toHaveBeenCalledTimes(25);
    expect((prisma as any).stockTransaction.create).toHaveBeenCalled();
  });
});
