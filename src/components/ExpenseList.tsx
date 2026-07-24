import { useState } from "react";
import { Expense, ExpenseCategory } from "../types";
import { 
  Search, 
  Filter, 
  ArrowUpDown, 
  Sparkles, 
  Trash2, 
  Edit3, 
  Eye, 
  FileSpreadsheet, 
  Calendar,
  Tag,
  Receipt,
  X,
  FileText
} from "lucide-react";

interface ExpenseListProps {
  expenses: Expense[];
  onDeleteExpense: (id: string) => void;
  onEditExpense: (expense: Expense) => void;
}

const CATEGORIES: (ExpenseCategory | "All")[] = [
  "All",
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
  "Food & Dining": "bg-amber-50 text-amber-700 border-amber-200",
  "Groceries": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Shopping": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Travel & Transport": "bg-blue-50 text-blue-700 border-blue-200",
  "Utilities & Bills": "bg-rose-50 text-rose-700 border-rose-200",
  "Entertainment": "bg-violet-50 text-violet-700 border-violet-200",
  "Health & Wellness": "bg-cyan-50 text-cyan-700 border-cyan-200",
  "Education": "bg-teal-50 text-teal-700 border-teal-200",
  "Other": "bg-slate-50 text-slate-700 border-slate-200"
};

export default function ExpenseList({ expenses, onDeleteExpense, onEditExpense }: ExpenseListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<(ExpenseCategory | "All")>("All");
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "amount-desc" | "amount-asc">("date-desc");
  
  // Lightbox for receipt viewing
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Filters and sorts
  const filteredExpenses = expenses
    .filter((exp) => {
      const matchSearch = 
        exp.merchant.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.description.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchCategory = selectedCategory === "All" || exp.category === selectedCategory;
      
      return matchSearch && matchCategory;
    })
    .sort((a, b) => {
      if (sortBy === "date-desc") {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (sortBy === "date-asc") {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (sortBy === "amount-desc") {
        return b.amount - a.amount;
      }
      if (sortBy === "amount-asc") {
        return a.amount - b.amount;
      }
      return 0;
    });

  const exportCSV = () => {
    const headers = "Date,Merchant,Category,Amount,Description,Is AI Parsed,Confidence\n";
    const rows = expenses.map(e => 
      `"${e.date}","${e.merchant.replace(/"/g, '""')}","${e.category}",${e.amount},"${e.description.replace(/"/g, '""')}",${e.isAiParsed || false},${e.confidence || ""}`
    ).join("\n");
    
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `ai_budget_tracker_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-5">
      
      {/* Header and Filter Control Area */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Receipt className="w-5 h-5 text-slate-500" />
            Transaction Log ledger
          </h2>
          <p className="text-xs text-slate-500">
            {filteredExpenses.length} of {expenses.length} records shown
          </p>
        </div>

        {/* Export CSV CTA */}
        {expenses.length > 0 && (
          <button
            onClick={exportCSV}
            className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 py-1.5 px-3.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Ledger CSV
          </button>
        )}
      </div>

      {/* Interactive Filter Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
        {/* Search */}
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search merchants or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50/50 focus:bg-white transition-colors"
          />
        </div>

        {/* Category selection */}
        <div className="md:col-span-4 relative">
          <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as ExpenseCategory | "All")}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50/50 focus:bg-white transition-colors appearance-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Sort select */}
        <div className="md:col-span-3 relative">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50/50 focus:bg-white transition-colors appearance-none"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Amount: High-Low</option>
            <option value="amount-asc">Amount: Low-High</option>
          </select>
        </div>
      </div>

      {/* Expenses Table/List representation */}
      {filteredExpenses.length === 0 ? (
        <div className="py-12 border-2 border-dashed border-slate-100 rounded-2xl text-center text-slate-400 text-xs">
          No matching transactions found.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto pr-1">
          {filteredExpenses.map((exp) => (
            <div 
              key={exp.id} 
              className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 group hover:bg-slate-50/50 transition-all rounded-xl px-3"
            >
              {/* Left Item Block */}
              <div className="flex items-start space-x-3.5">
                {/* Category Icon Badge / Indicator */}
                <div className={`p-2 rounded-xl border text-xs font-bold ${CATEGORY_COLORS[exp.category] || "bg-slate-50 text-slate-700"}`}>
                  <Tag className="w-4.5 h-4.5" />
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="font-bold text-slate-800 text-sm leading-none">{exp.merchant}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[exp.category]}`}>
                      {exp.category}
                    </span>
                    {exp.isAiParsed && (
                      <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 text-[9px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5 text-indigo-500" />
                        AI ({exp.confidence || 90}%)
                      </span>
                    )}
                  </div>
                  
                  {exp.description && (
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <FileText className="w-3 h-3 text-slate-400" />
                      {exp.description}
                    </p>
                  )}
                  
                  <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" />
                    <span>{exp.date}</span>
                  </div>
                </div>
              </div>

              {/* Right Item Block: Amount & Action options */}
              <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-0 border-slate-100/50 pt-2.5 sm:pt-0">
                <div className="text-left sm:text-right space-y-0.5">
                  <span className="text-base font-extrabold text-slate-800 leading-none">
                    ${exp.amount.toFixed(2)}
                  </span>
                  {exp.receiptImage && (
                    <button
                      onClick={() => setLightboxImage(exp.receiptImage!)}
                      className="text-[9px] text-indigo-600 font-semibold flex items-center gap-0.5 hover:underline cursor-pointer"
                    >
                      <Receipt className="w-3 h-3" />
                      View Receipt Photo
                    </button>
                  )}
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => onEditExpense(exp)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                    title="Edit transaction"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteExpense(exp.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Lightbox Receipt Popup */}
      {lightboxImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div 
            className="relative bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl p-4 flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <Receipt className="w-4 h-4" />
                Receipt Image Source
              </span>
              <button 
                onClick={() => setLightboxImage(null)}
                className="p-1 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="overflow-y-auto flex-1 mt-4 rounded-xl border border-slate-150 flex items-center justify-center bg-slate-50 min-h-[300px]">
              <img 
                src={lightboxImage} 
                alt="Source Receipt full" 
                className="max-h-[60vh] object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
