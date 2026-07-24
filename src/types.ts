export interface Expense {
  id: string;
  amount: number;
  currency: string;
  date: string;
  merchant: string;
  category: ExpenseCategory;
  description: string;
  receiptImage?: string; // Base64 or object URL representing the uploaded receipt
  isAiParsed?: boolean;
  confidence?: number;
  createdAt: string;
}

export type ExpenseCategory =
  | "Food & Dining"
  | "Groceries"
  | "Shopping"
  | "Travel & Transport"
  | "Utilities & Bills"
  | "Entertainment"
  | "Health & Wellness"
  | "Education"
  | "Other";

export interface CategoryBudget {
  category: ExpenseCategory;
  limit: number;
}

export interface MonthlyBudget {
  totalLimit: number;
  categoryBudgets: CategoryBudget[];
}
