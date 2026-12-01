export type Role = "ADMIN" | "STAFF" | "MANAGER";

export type TransactionType = "IN" | "OUT" | "ADJUSTMENT" | "REVERSAL";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  category: { id: string; name: string };
  unit: string;
  purchasePrice: number | string;
  sellingPrice: number | string;
  currentStock: number;
  minStock: number;
  stockStatus: "NORMAL" | "RENDAH" | "HABIS";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  recentMovements?: StockMovementItem[];
}

export interface StockMovementItem {
  id: string;
  docNumber: string;
  type: TransactionType;
  transactionDate: string;
  partner: string;
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  createdBy: string;
}

export interface TransactionSummary {
  id: string;
  docNumber: string;
  type: TransactionType;
  transactionDate: string;
  partner: string;
  itemCount: number;
  createdBy: string;
  isReversed: boolean;
  reversalDocNumber?: string | null;
  reversalOfDocNumber?: string | null;
  createdAt: string;
}

export interface TransactionDetailItem {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  unit: string;
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  unitCost?: number | null;
}

export interface TransactionDetail {
  id: string;
  docNumber: string;
  type: TransactionType;
  transactionDate: string;
  destination?: string | null;
  reason?: string | null;
  notes?: string | null;
  supplier?: { id: string; name: string; contactPerson?: string; phone?: string } | null;
  creator: { id: string; name: string; email: string; role: Role };
  isReversed: boolean;
  reversedBy?: { id: string; docNumber: string; createdAt: string } | null;
  reversalOf?: { id: string; docNumber: string; createdAt: string } | null;
  createdAt: string;
  items: TransactionDetailItem[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  error?: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

