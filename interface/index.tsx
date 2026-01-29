export type UserRole = "admin";

export interface User {
  id?: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  phone?: string;
  designation?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  whatsappNumber?: string | null;
  email?: string | null;
  address?: string | null;
  createdAt?: string;
  updatedAt?: string;
  totals?: {
    totalDue: number;
    totalDeposit: number;
    totalAdjustments?: number;
    outstanding: number;
  };
  meta?: {
    hasDueToday?: boolean;
    hasAdvancePayment?: boolean;
    lastEntryDate?: string | null;
  };
}

export type LedgerEntryType = "DUE" | "DEPOSIT" | "ADJUSTMENT";

export interface LedgerEntry {
  id: string;
  customerId: string;
  type: LedgerEntryType;
  productName: string;
  amount: number;
  note?: string | null;
  entryDay: string;
  entryDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerLedgerResponse {
  customer: Customer;
  entries: LedgerEntry[];
  lastMonthEntries: LedgerEntry[];
  totals: {
    totalDue: number;
    totalDeposit: number;
    totalAdjustments?: number;
    outstanding: number;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

export interface DashboardStats {
  totalSales: number;
  totalDeposits: number;
  totalDues: number;
  totalAdjustments?: number;
  topOutstanding: Array<{ id: string; name: string; outstanding: number }>;
}
