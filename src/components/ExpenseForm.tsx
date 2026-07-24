import { useState, FormEvent, useEffect } from "react";
import { Expense, ExpenseCategory } from "../types";
import { PlusCircle, Edit3, DollarSign, Calendar, Tag, Store, FileText, Check } from "lucide-react";

interface ExpenseFormProps {
  onAddExpense: (expense: Omit<Expense, "id" | "createdAt">) => void;
  editingExpense?: Expense | null;
  onUpdateExpense?: (id: string, updatedFields: Partial<Expense>) => void;
  onCancelEdit?: () => void;
}

const CATEGORIES: ExpenseCategory[] = [
  "Food & Dining",
  "Groceries",
  "Shopping",
  "Travel & Transport",
  "Utilities & Bills",
  "Entertainment",
  "Health & Wellness",
  "Education",
  "Other"
];

export default function ExpenseForm({ 
  onAddExpense, 
  editingExpense, 
  onUpdateExpense, 
  onCancelEdit 
}: ExpenseFormProps) {
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [category, setCategory] = useState<ExpenseCategory>("Food & Dining");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Populate form if in edit mode
  useEffect(() => {
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setMerchant(editingExpense.merchant);
      setDate(editingExpense.date);
      setCategory(editingExpense.category);
      setDescription(editingExpense.description);
      setError(null);
    } else {
      resetForm();
    }
  }, [editingExpense]);

  const resetForm = () => {
    setAmount("");
    setMerchant("");
    setDate(new Date().toISOString().split("T")[0]);
    setCategory("Food & Dining");
    setDescription("");
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please provide a valid, positive expense amount.");
      return;
    }

    if (!merchant.trim()) {
      setError("Please enter the merchant or store name.");
      return;
    }

    if (!date) {
      setError("Please pick a transaction date.");
      return;
    }

    const payload = {
      amount: parsedAmount,
      currency: "$",
      date,
      merchant: merchant.trim(),
      category,
      description: description.trim(),
    };

    if (editingExpense && onUpdateExpense) {
      onUpdateExpense(editingExpense.id, payload);
      if (onCancelEdit) onCancelEdit();
    } else {
      onAddExpense(payload);
    }

    resetForm();
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
          {editingExpense ? (
            <>
              <Edit3 className="w-4 h-4 text-amber-500" />
              Modify Log Entry
            </>
          ) : (
            <>
              <PlusCircle className="w-4 h-4 text-indigo-500" />
              Manual Spend Entry
            </>
          )}
        </h2>
        {editingExpense && onCancelEdit && (
          <button
            onClick={onCancelEdit}
            className="text-[11px] text-slate-400 hover:text-slate-600 transition-colors"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-medium leading-relaxed">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        
        {/* Input Amount */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-500 flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-slate-400" />
            Amount (USD)
          </label>
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-bold bg-slate-50/50 focus:bg-white transition-colors text-slate-800 text-sm"
            placeholder="e.g. 14.50"
          />
        </div>

        {/* Input Merchant */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-500 flex items-center gap-1.5">
            <Store className="w-3.5 h-3.5 text-slate-400" />
            Merchant / Store
          </label>
          <input
            type="text"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-semibold bg-slate-50/50 focus:bg-white transition-colors text-slate-800"
            placeholder="e.g. Whole Foods, Shell"
          />
        </div>

        {/* Input Date */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-500 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Transaction Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50/50 focus:bg-white transition-colors text-slate-800"
          />
        </div>

        {/* Select Category */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-500 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-slate-400" />
            Expense Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-semibold bg-slate-50/50 focus:bg-white transition-colors text-slate-800"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Input Description */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-500 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            Description / Items
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50/50 focus:bg-white transition-colors text-slate-800 resize-none"
            placeholder="Items bought, specific context or general notes..."
          />
        </div>

        {/* Action Button */}
        <button
          type="submit"
          className={`w-full py-2.5 rounded-xl font-bold text-white shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            editingExpense 
              ? "bg-amber-500 hover:bg-amber-600 hover:shadow-md" 
              : "bg-slate-800 hover:bg-slate-900 hover:shadow-md"
          }`}
        >
          {editingExpense ? (
            <>
              <Check className="w-4 h-4" />
              Save Modifications
            </>
          ) : (
            <>
              <PlusCircle className="w-4 h-4" />
              Log Transaction
            </>
          )}
        </button>
      </form>
    </div>
  );
}
