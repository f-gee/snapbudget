import { useState, useEffect } from "react";
import { Expense, MonthlyBudget, ExpenseCategory } from "./types";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import ReceiptScanner from "./components/ReceiptScanner";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseList from "./components/ExpenseList";
import BudgetSettings from "./components/BudgetSettings";
import SavingsAdvisor from "./components/SavingsAdvisor";
import { 
  Sparkles, 
  Settings, 
  Plus, 
  HelpCircle, 
  TrendingUp, 
  Wallet,
  SparkleIcon,
  PiggyBank
} from "lucide-react";

// Default seed expenses to make the app look stunning and populated on first load
const SEED_EXPENSES: Expense[] = [
  {
    id: "seed-1",
    amount: 12.45,
    currency: "$",
    date: "2026-07-18",
    merchant: "Starbucks Coffee",
    category: "Food & Dining",
    description: "Macchiato and blueberry scone",
    isAiParsed: true,
    confidence: 96,
    createdAt: "2026-07-18T14:30:00Z"
  },
  {
    id: "seed-2",
    amount: 142.50,
    currency: "$",
    date: "2026-07-15",
    merchant: "Whole Foods",
    category: "Groceries",
    description: "Weekly fresh organic produce, milk, salmon, and pantry items",
    isAiParsed: true,
    confidence: 98,
    createdAt: "2026-07-15T10:15:00Z"
  },
  {
    id: "seed-3",
    amount: 129.00,
    currency: "$",
    date: "2026-07-11",
    merchant: "Apple Store",
    category: "Shopping",
    description: "MagSafe Charger and silicone protective phone case",
    isAiParsed: false,
    createdAt: "2026-07-11T16:45:00Z"
  },
  {
    id: "seed-4",
    amount: 45.00,
    currency: "$",
    date: "2026-07-14",
    merchant: "Shell Fuel Station",
    category: "Travel & Transport",
    description: "Premium fuel fill-up",
    isAiParsed: true,
    confidence: 92,
    createdAt: "2026-07-14T08:20:00Z"
  },
  {
    id: "seed-5",
    amount: 85.00,
    currency: "$",
    date: "2026-07-02",
    merchant: "Comcast Xfinity",
    category: "Utilities & Bills",
    description: "Gigabit broadband home internet subscription",
    isAiParsed: false,
    createdAt: "2026-07-02T06:00:00Z"
  },
  {
    id: "seed-6",
    amount: 35.00,
    currency: "$",
    date: "2026-07-08",
    merchant: "AMC Theatres",
    category: "Entertainment",
    description: "Two movie tickets and bucket of popcorn",
    isAiParsed: false,
    createdAt: "2026-07-08T20:10:00Z"
  },
  {
    id: "seed-7",
    amount: 60.00,
    currency: "$",
    date: "2026-07-01",
    merchant: "Planet Fitness",
    category: "Health & Wellness",
    description: "Monthly black card gym membership fee",
    isAiParsed: false,
    createdAt: "2026-07-01T07:00:00Z"
  }
];

const DEFAULT_BUDGET: MonthlyBudget = {
  totalLimit: 1200,
  categoryBudgets: [
    { category: "Food & Dining", limit: 200 },
    { category: "Groceries", limit: 300 },
    { category: "Shopping", limit: 200 },
    { category: "Travel & Transport", limit: 150 },
    { category: "Utilities & Bills", limit: 150 },
    { category: "Entertainment", limit: 100 },
    { category: "Health & Wellness", limit: 100 },
    { category: "Education", limit: 50 },
    { category: "Other", limit: 100 }
  ]
};

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budget, setBudget] = useState<MonthlyBudget>(DEFAULT_BUDGET);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<"smart-scan" | "manual">("smart-scan");

  // Load from local storage
  useEffect(() => {
    const savedExpenses = localStorage.getItem("ai_budget_expenses");
    if (savedExpenses) {
      try {
        setExpenses(JSON.parse(savedExpenses));
      } catch (e) {
        setExpenses(SEED_EXPENSES);
      }
    } else {
      setExpenses(SEED_EXPENSES);
      localStorage.setItem("ai_budget_expenses", JSON.stringify(SEED_EXPENSES));
    }

    const savedBudget = localStorage.getItem("ai_budget_config");
    if (savedBudget) {
      try {
        setBudget(JSON.parse(savedBudget));
      } catch (e) {
        setBudget(DEFAULT_BUDGET);
      }
    }
  }, []);

  // Save to local storage helpers
  const saveExpenses = (newExpenses: Expense[]) => {
    setExpenses(newExpenses);
    localStorage.setItem("ai_budget_expenses", JSON.stringify(newExpenses));
  };

  const handleAddExpense = (expenseData: Omit<Expense, "id" | "createdAt">) => {
    const newExpense: Expense = {
      ...expenseData,
      id: "exp-" + Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString()
    };
    const updated = [newExpense, ...expenses];
    saveExpenses(updated);
  };

  const handleDeleteExpense = (id: string) => {
    const updated = expenses.filter(e => e.id !== id);
    saveExpenses(updated);
    if (editingExpense?.id === id) {
      setEditingExpense(null);
    }
  };

  const handleUpdateExpense = (id: string, updatedFields: Partial<Expense>) => {
    const updated = expenses.map(e => e.id === id ? { ...e, ...updatedFields } : e);
    saveExpenses(updated);
  };

  const handleSaveBudget = (newBudget: MonthlyBudget) => {
    setBudget(newBudget);
    localStorage.setItem("ai_budget_config", JSON.stringify(newBudget));
  };

  return (
    <div id="app-root" className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* Visual Header Branding */}
      <header className="bg-slate-900 text-white py-5 px-6 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-600/30">
              <PiggyBank className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight flex items-center gap-1.5">
                AI Budget Tracker
                <span className="text-[10px] bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest leading-none">
                  Smart Beta
                </span>
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">
                Autopilot OCR expense extraction powered securely by server-side Gemini AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`w-full sm:w-auto px-4 py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                showSettings
                  ? "bg-indigo-600 border-indigo-500 text-white shadow-xs"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:border-slate-600"
              }`}
            >
              <Settings className="w-4 h-4" />
              Budget Controls
            </button>
          </div>
        </div>
      </header>

      {/* Main Core View Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        
        {/* Sliding Budget settings panel */}
        {showSettings && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-300">
            <BudgetSettings 
              currentBudget={budget} 
              onSaveBudget={handleSaveBudget} 
            />
          </div>
        )}

        {/* Analytics Section */}
        <AnalyticsDashboard expenses={expenses} budget={budget} />

        {/* AI Savings Advice and Price Search */}
        <SavingsAdvisor expenses={expenses} budget={budget} />

        {/* Layout Partition: Left Inputs, Right Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Logging Inputs (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Split Switcher Tabs */}
            <div className="bg-white p-1 rounded-2xl border border-slate-100 shadow-xs flex text-xs font-bold">
              <button
                onClick={() => {
                  setActiveTab("smart-scan");
                  setEditingExpense(null);
                }}
                className={`flex-1 py-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "smart-scan"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                AI Smart-Scan
              </button>
              <button
                onClick={() => setActiveTab("manual")}
                className={`flex-1 py-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "manual"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Plus className="w-4 h-4" />
                Manual Entry
              </button>
            </div>

            {/* active tab rendering */}
            {activeTab === "smart-scan" && !editingExpense ? (
              <ReceiptScanner onAddExpense={handleAddExpense} />
            ) : (
              <ExpenseForm 
                onAddExpense={handleAddExpense}
                editingExpense={editingExpense}
                onUpdateExpense={handleUpdateExpense}
                onCancelEdit={() => setEditingExpense(null)}
              />
            )}

            {/* Editing Helper Banner */}
            {editingExpense && activeTab === "smart-scan" && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-2">
                <p className="font-bold">Currently Editing Entry</p>
                <p className="text-slate-600">You are editing a logged receipt. Submit details on the manual tab to finalize, or cancel edit.</p>
                <button
                  onClick={() => setEditingExpense(null)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel Edit
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Ledger (7 cols) */}
          <div className="lg:col-span-7">
            <ExpenseList 
              expenses={expenses} 
              onDeleteExpense={handleDeleteExpense} 
              onEditExpense={(exp) => {
                setEditingExpense(exp);
                setActiveTab("manual");
                // Scroll to form smoothly
                window.scrollTo({ top: 350, behavior: 'smooth' });
              }} 
            />
          </div>

        </div>

      </main>

      {/* Visual Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 mt-12 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-6 space-y-2">
          <p className="font-semibold text-slate-500">AI Budget Tracker © 2026</p>
          <p className="max-w-md mx-auto leading-relaxed">
            A state-of-the-art secure single-page sandbox tracking tool. Receipt parsing is processed server-side via Gemini models keeping credentials hidden. Data is stored entirely locally on your browser.
          </p>
        </div>
      </footer>

    </div>
  );
}
