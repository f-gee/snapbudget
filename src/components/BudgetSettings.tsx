import { useState, useEffect } from "react";
import { MonthlyBudget, ExpenseCategory, CategoryBudget } from "../types";
import { Sliders, Save, DollarSign, ListCollapse, Check, Tag } from "lucide-react";

interface BudgetSettingsProps {
  currentBudget: MonthlyBudget;
  onSaveBudget: (budget: MonthlyBudget) => void;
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

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  "Food & Dining": "border-amber-200 text-amber-700 bg-amber-50/50",
  "Groceries": "border-emerald-200 text-emerald-700 bg-emerald-50/50",
  "Shopping": "border-indigo-200 text-indigo-700 bg-indigo-50/50",
  "Travel & Transport": "border-blue-200 text-blue-700 bg-blue-50/50",
  "Utilities & Bills": "border-rose-200 text-rose-700 bg-rose-50/50",
  "Entertainment": "border-violet-200 text-violet-700 bg-violet-50/50",
  "Health & Wellness": "border-cyan-200 text-cyan-700 bg-cyan-50/50",
  "Education": "border-teal-200 text-teal-700 bg-teal-50/50",
  "Other": "border-slate-200 text-slate-700 bg-slate-50/50"
};

export default function BudgetSettings({ currentBudget, onSaveBudget }: BudgetSettingsProps) {
  const [totalLimit, setTotalLimit] = useState(String(currentBudget.totalLimit));
  const [categoryLimits, setCategoryLimits] = useState<Record<ExpenseCategory, string>>(() => {
    const limits: Record<ExpenseCategory, string> = {} as any;
    CATEGORIES.forEach((cat) => {
      const existing = currentBudget.categoryBudgets.find((cb) => cb.category === cat);
      limits[cat] = existing ? String(existing.limit) : "0";
    });
    return limits;
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  // Sync state if currentBudget props change
  useEffect(() => {
    setTotalLimit(String(currentBudget.totalLimit));
    const limits: Record<ExpenseCategory, string> = {} as any;
    CATEGORIES.forEach((cat) => {
      const existing = currentBudget.categoryBudgets.find((cb) => cb.category === cat);
      limits[cat] = existing ? String(existing.limit) : "0";
    });
    setCategoryLimits(limits);
  }, [currentBudget]);

  const handleCategoryLimitChange = (cat: ExpenseCategory, val: string) => {
    setCategoryLimits({
      ...categoryLimits,
      [cat]: val,
    });
  };

  const handleSave = () => {
    const parsedTotal = parseFloat(totalLimit) || 0;
    
    const categoryBudgetsList: CategoryBudget[] = CATEGORIES.map((cat) => ({
      category: cat,
      limit: parseFloat(categoryLimits[cat]) || 0,
    }));

    onSaveBudget({
      totalLimit: parsedTotal,
      categoryBudgets: categoryBudgetsList,
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
    }, 2500);
  };

  // Sum of individual category budgets
  const sumCategoryLimits: number = (Object.values(categoryLimits) as string[]).reduce(
    (sum: number, val: string) => sum + (parseFloat(val) || 0),
    0
  );

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
      
      <div className="flex justify-between items-center border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 tracking-tight flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-500" />
            Budget Controls
          </h2>
          <p className="text-xs text-slate-500">Configure thresholds to monitor spent patterns</p>
        </div>

        {/* Saved Success Badge */}
        {savedSuccess && (
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            Settings Saved
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
        
        {/* Left Section: Master Budget Threshold (4 cols) */}
        <div className="md:col-span-4 bg-slate-50/50 border border-slate-150 p-5 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div>
              <span className="font-bold text-slate-700 text-sm block">Master Spent Limit</span>
              <p className="text-[11px] text-slate-400 mt-0.5">Maximum total budget limit across all categories.</p>
            </div>

            <div className="relative">
              <span className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 font-bold text-base">$</span>
              <input
                type="number"
                value={totalLimit}
                onChange={(e) => setTotalLimit(e.target.value)}
                className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-extrabold text-slate-800 text-base bg-white shadow-xs transition-colors"
                placeholder="e.g. 2000"
              />
            </div>
          </div>

          <div className="space-y-3.5 border-t border-slate-150 pt-4">
            <div className="flex justify-between items-center text-[11px] font-medium text-slate-500">
              <span>Category Caps Total:</span>
              <span className={`font-bold ${sumCategoryLimits > parseFloat(totalLimit) ? "text-amber-600" : "text-indigo-600"}`}>
                ${sumCategoryLimits.toFixed(2)}
              </span>
            </div>

            {sumCategoryLimits > parseFloat(totalLimit) && (
              <p className="text-[10px] text-amber-600 font-medium leading-relaxed">
                * Note: Your category-specific limits total exceeds your master spending limit.
              </p>
            )}

            <button
              onClick={handleSave}
              className="w-full py-2.5 rounded-xl font-bold text-white bg-slate-800 hover:bg-slate-900 transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Budget Limits
            </button>
          </div>
        </div>

        {/* Right Section: Category-specific Budgets (8 cols) */}
        <div className="md:col-span-8 space-y-4">
          <div>
            <span className="font-bold text-slate-700 text-sm block">Category Specific Caps</span>
            <p className="text-[11px] text-slate-400 mt-0.5">Fine-tune spend thresholds for specialized category divisions.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[340px] overflow-y-auto pr-1">
            {CATEGORIES.map((cat) => (
              <div 
                key={cat} 
                className={`p-3 rounded-xl border flex flex-col justify-between space-y-2 transition-shadow ${CATEGORY_COLORS[cat]}`}
              >
                <div className="flex items-center space-x-1.5">
                  <Tag className="w-3.5 h-3.5 opacity-80" />
                  <span className="font-semibold text-slate-800 text-xs">{cat}</span>
                </div>

                <div className="relative">
                  <span className="text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 font-semibold text-xs">$</span>
                  <input
                    type="number"
                    value={categoryLimits[cat]}
                    onChange={(e) => handleCategoryLimitChange(cat, e.target.value)}
                    className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200/60 focus:outline-none focus:border-indigo-500 font-bold text-xs text-slate-800 bg-white"
                    placeholder="0"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
