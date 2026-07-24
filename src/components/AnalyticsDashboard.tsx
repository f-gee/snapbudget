import { useState } from "react";
import { motion } from "motion/react";
import { Expense, ExpenseCategory, MonthlyBudget } from "../types";
import { 
  TrendingUp, 
  DollarSign, 
  PieChart as PieIcon, 
  AlertTriangle, 
  CheckCircle, 
  Calendar,
  Sparkles
} from "lucide-react";

interface AnalyticsDashboardProps {
  expenses: Expense[];
  budget: MonthlyBudget;
}

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  "Food & Dining": "bg-amber-500 text-amber-500 border-amber-200",
  "Groceries": "bg-emerald-500 text-emerald-500 border-emerald-200",
  "Shopping": "bg-indigo-500 text-indigo-500 border-indigo-200",
  "Travel & Transport": "bg-blue-500 text-blue-500 border-blue-200",
  "Utilities & Bills": "bg-rose-500 text-rose-500 border-rose-200",
  "Entertainment": "bg-violet-500 text-violet-500 border-violet-200",
  "Health & Wellness": "bg-cyan-500 text-cyan-500 border-cyan-200",
  "Education": "bg-teal-500 text-teal-500 border-teal-200",
  "Other": "bg-slate-500 text-slate-500 border-slate-200"
};

const CATEGORY_HEX_COLORS: Record<ExpenseCategory, string> = {
  "Food & Dining": "#f59e0b",
  "Groceries": "#10b981",
  "Shopping": "#6366f1",
  "Travel & Transport": "#3b82f6",
  "Utilities & Bills": "#f43f5e",
  "Entertainment": "#8b5cf6",
  "Health & Wellness": "#06b6d4",
  "Education": "#0f766e",
  "Other": "#64748b"
};

export default function AnalyticsDashboard({ expenses, budget }: AnalyticsDashboardProps) {
  const [timeframe, setTimeframe] = useState<"month" | "all">("month");

  // Filter expenses by selected timeframe
  const filteredExpenses = expenses.filter(exp => {
    if (timeframe === "all") return true;
    
    // Check if within current month (assume current local year/month, which is July 2026 based on metadata)
    const expDate = new Date(exp.date);
    const now = new Date("2026-07-19");
    return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
  });

  const totalSpent = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const averageSpent = filteredExpenses.length > 0 ? totalSpent / filteredExpenses.length : 0;
  
  // Calculate expenses by category
  const categoryTotals = filteredExpenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<ExpenseCategory, number>);

  // Find max category spend
  const topCategoryEntry = Object.entries(categoryTotals).reduce(
    (max, curr) => (curr[1] > max[1] ? curr : max),
    ["None", 0] as [string, number]
  );

  const budgetUsagePercent = budget.totalLimit > 0 ? (totalSpent / budget.totalLimit) * 100 : 0;

  // Monthly budget alert warnings
  const budgetWarnings = budget.categoryBudgets.map(catBudget => {
    const spent = categoryTotals[catBudget.category] || 0;
    const percent = catBudget.limit > 0 ? (spent / catBudget.limit) * 100 : 0;
    return {
      category: catBudget.category,
      spent,
      limit: catBudget.limit,
      percent
    };
  }).filter(item => item.percent >= 80);

  // Group by category for visual charts
  const chartData = Object.entries(CATEGORY_COLORS).map(([cat]) => {
    const category = cat as ExpenseCategory;
    const spent = categoryTotals[category] || 0;
    const limitObj = budget.categoryBudgets.find(b => b.category === category);
    const limit = limitObj ? limitObj.limit : 0;
    const percent = totalSpent > 0 ? (spent / totalSpent) * 100 : 0;
    const budgetPercent = limit > 0 ? (spent / limit) * 100 : 0;

    return {
      category,
      spent,
      limit,
      percent,
      budgetPercent
    };
  }).filter(item => item.spent > 0).sort((a, b) => b.spent - a.spent);

  // Simple daily trends logic (last 7 days of expenses)
  const sortedByDate = [...filteredExpenses]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Timeframe selector header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 tracking-tight">Overview & Analytics</h2>
          <p className="text-xs text-slate-500">Real-time spend tracking and budget diagnostics</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setTimeframe("month")}
            className={`px-3 py-1.5 rounded-md transition-all ${
              timeframe === "month"
                ? "bg-white text-slate-800 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            This Month
          </button>
          <button
            onClick={() => setTimeframe("all")}
            className={`px-3 py-1.5 rounded-md transition-all ${
              timeframe === "all"
                ? "bg-white text-slate-800 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            All-Time
          </button>
        </div>
      </div>

      {/* Grid of Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center space-x-4"
        >
          <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Expenditures</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5">${totalSpent.toFixed(2)}</p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center space-x-4"
        >
          <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Average Transaction</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5">${averageSpent.toFixed(2)}</p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-center space-x-4"
        >
          <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl">
            <PieIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Top Category Spend</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5 truncate max-w-[180px]">
              {topCategoryEntry[0]}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Main Analysis Area: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Budget Usage Gauge & Warnings (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col items-center">
            <h3 className="text-sm font-semibold text-slate-700 w-full mb-4 text-left">Monthly Budget Dial</h3>
            
            {/* Custom Radial dial */}
            <div className="relative flex items-center justify-center w-40 h-40 mt-2">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Background circle */}
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  stroke="#f1f5f9" 
                  strokeWidth="8" 
                  fill="transparent" 
                />
                {/* Dynamic dial value */}
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  stroke={budgetUsagePercent > 100 ? "#f43f5e" : budgetUsagePercent > 80 ? "#eab308" : "#6366f1"} 
                  strokeWidth="8" 
                  fill="transparent" 
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * Math.min(budgetUsagePercent, 100)) / 100}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              {/* Inside details */}
              <div className="absolute flex flex-col items-center text-center">
                <span className="text-2xl font-bold text-slate-800">{Math.round(budgetUsagePercent)}%</span>
                <span className="text-[10px] text-slate-400 font-medium tracking-wider uppercase mt-0.5">Used</span>
              </div>
            </div>

            <div className="text-center mt-4 w-full">
              <p className="text-xs font-medium text-slate-400">Total Spent vs Limit</p>
              <div className="flex justify-center items-baseline gap-1 mt-1">
                <span className="text-lg font-bold text-slate-800">${totalSpent.toFixed(2)}</span>
                <span className="text-xs text-slate-400">/</span>
                <span className="text-sm font-medium text-slate-500">${budget.totalLimit.toFixed(2)}</span>
              </div>
            </div>

            {/* AI Advisor Card inside */}
            <div className="mt-5 w-full p-4 bg-indigo-50/50 rounded-xl border border-indigo-100/50 flex items-start space-x-3 text-xs text-indigo-950">
              <Sparkles className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <span className="font-semibold text-indigo-900">AI Advisor Says:</span>
                {budgetUsagePercent > 100 ? (
                  <p className="mt-1 leading-relaxed text-slate-700">You are over budget by <span className="font-bold text-rose-600">${(totalSpent - budget.totalLimit).toFixed(2)}</span>. Consider freezing non-essential Shopping or Dining expenses.</p>
                ) : budgetUsagePercent > 85 ? (
                  <p className="mt-1 leading-relaxed text-slate-700">Approaching your budget roof. Only critical utilities and grocery items should be planned for the remaining week.</p>
                ) : (
                  <p className="mt-1 leading-relaxed text-slate-700">Healthy spending tempo! You have <span className="font-semibold text-emerald-700">${(budget.totalLimit - totalSpent).toFixed(2)}</span> of safety runway left.</p>
                )}
              </div>
            </div>
          </div>

          {/* Budget Warnings Panel */}
          {budgetWarnings.length > 0 && (
            <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-xs space-y-3">
              <div className="flex items-center space-x-2 text-rose-600">
                <AlertTriangle className="w-4.5 h-4.5" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Budget Alert Thresholds</h4>
              </div>
              <div className="space-y-2 text-xs">
                {budgetWarnings.map((warning, index) => (
                  <div key={index} className="p-3 bg-rose-50/30 border border-rose-100/50 rounded-xl space-y-1.5">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>{warning.category}</span>
                      <span className="text-rose-600">{Math.round(warning.percent)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-rose-500 h-full rounded-full transition-all" 
                        style={{ width: `${Math.min(warning.percent, 100)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-500 flex justify-between">
                      <span>Spent: ${warning.spent.toFixed(2)}</span>
                      <span>Cap: ${warning.limit.toFixed(2)}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Category Breakdown & Trend Lines (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-5">
            <h3 className="text-sm font-semibold text-slate-700">Spend Distribution by Category</h3>

            {chartData.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No expense data recorded in this period.
              </div>
            ) : (
              <div className="space-y-4">
                {chartData.map((item, index) => {
                  const colorClass = CATEGORY_COLORS[item.category].split(" ")[0]; // Get background color
                  return (
                    <div key={index} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2">
                          <span className={`w-3 h-3 rounded-full ${colorClass}`} />
                          <span className="font-semibold text-slate-700">{item.category}</span>
                          <span className="text-[10px] text-slate-400">({Math.round(item.percent)}%)</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-800">${item.spent.toFixed(2)}</span>
                          {item.limit > 0 && (
                            <span className="text-[10px] text-slate-400 block">
                              Limit: ${item.limit} ({Math.round(item.budgetPercent)}%)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Custom Dual Bar (Spent vs Limit) */}
                      <div className="relative w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        {/* Budget Limit Tick / shadow representation */}
                        <div 
                          className={`h-full rounded-full ${colorClass} transition-all duration-500`}
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick List of Recent Transactions */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-700">Recent Pulse Transactions</h3>
              <Calendar className="w-4 h-4 text-slate-400" />
            </div>

            {sortedByDate.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                No recent transactions to display.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {sortedByDate.map((exp, index) => (
                  <div key={exp.id || index} className="py-3 flex items-center justify-between hover:bg-slate-50/50 transition-all rounded-lg px-2">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-800">{exp.merchant}</p>
                      <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                        <span>{exp.date}</span>
                        <span>•</span>
                        <span>{exp.category}</span>
                      </div>
                    </div>
                    <div className="text-right font-bold text-slate-800">
                      ${exp.amount.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
