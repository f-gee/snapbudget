import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Expense, MonthlyBudget, ExpenseCategory } from "../types";
import { 
  Sparkles, 
  Search, 
  PiggyBank, 
  TrendingDown, 
  Lightbulb, 
  Percent, 
  ArrowRight, 
  HelpCircle,
  Loader2,
  DollarSign,
  AlertCircle
} from "lucide-react";

interface SavingsAdvisorProps {
  expenses: Expense[];
  budget: MonthlyBudget;
}

interface PriceSearchResult {
  originalEstimatedCost: number;
  cheaperAlternativeName: string;
  cheaperPrice: number;
  potentialSavings: number;
  savingsPercentage: number;
  tips: string[];
}

export default function SavingsAdvisor({ expenses, budget }: SavingsAdvisorProps) {
  // Tabs: "percentages" (x% of expenses) and "price-search"
  const [activeSubTab, setActiveSubTab] = useState<"advisor" | "price-search">("advisor");
  
  // Local state for AI Advice
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  // Local state for Price Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory>("Food & Dining");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<PriceSearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Calculate local dynamic analytics: percent of total expenses per category
  const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  
  const categorySpentMap = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<ExpenseCategory, number>);

  const categoryPercentages = Object.entries(categorySpentMap).map(([cat, amount]) => {
    const percent = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
    return {
      category: cat as ExpenseCategory,
      amount,
      percent
    };
  }).sort((a, b) => b.percent - a.percent);

  // Generate customized AI diagnosis from backend
  const generateAiAdvice = async () => {
    setIsGeneratingAdvice(true);
    setAdviceError(null);
    try {
      const response = await fetch("/api/savings-advice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ expenses, budget })
      });
      if (!response.ok) {
        throw new Error("Unable to retrieve savings advice.");
      }
      const data = await response.json();
      setAiAdvice(data.advice);
    } catch (err: any) {
      setAdviceError("Failed to fetch advice from Gemini. Please make sure your API key is configured correctly.");
    } finally {
      setIsGeneratingAdvice(false);
    }
  };

  // Perform Gemini-powered Price Search
  const handlePriceSearch = async (queryToSearch?: string) => {
    const q = queryToSearch || searchQuery;
    if (!q.trim()) return;
    
    setIsSearching(true);
    setSearchError(null);
    setSearchResult(null);

    try {
      const response = await fetch("/api/price-search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ query: q, category: selectedCategory })
      });

      if (!response.ok) {
        throw new Error("Failed to search prices.");
      }

      const data = await response.json();
      setSearchResult(data);
    } catch (err: any) {
      setSearchError("Price search lookup failed. Please double check your Gemini API key in Settings > Secrets.");
    } finally {
      setIsSearching(false);
    }
  };

  // Suggest search options based on expenses or generic things
  const suggestedSearches = [
    { label: "Starbucks Macchiato", category: "Food & Dining" as ExpenseCategory },
    { label: "Gigabit Broadband", category: "Utilities & Bills" as ExpenseCategory },
    { label: "Whole Foods Organics", category: "Groceries" as ExpenseCategory },
    { label: "Premium Car Fuel", category: "Travel & Transport" as ExpenseCategory },
  ];

  return (
    <div id="savings-advisor-card" className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
      
      {/* Title Header bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
            AI Smart Advice & Savings Finder
          </h2>
          <p className="text-xs text-slate-500">Discover where you're overpaying and hunt down cheaper alternatives</p>
        </div>

        {/* Tab Selector Buttons */}
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-150 text-xs font-bold w-full sm:w-auto">
          <button
            onClick={() => setActiveSubTab("advisor")}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === "advisor"
                ? "bg-white text-indigo-700 shadow-xs border border-slate-150"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Percent className="w-4 h-4" />
            Category Insights
          </button>
          <button
            onClick={() => setActiveSubTab("price-search")}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === "price-search"
                ? "bg-white text-indigo-700 shadow-xs border border-slate-150"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Search className="w-4 h-4" />
            Alternative Price Search
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        
        {/* TAB 1: Category Breakdowns & Personalized Diagnosis */}
        {activeSubTab === "advisor" && (
          <motion.div
            key="advisor-panel"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-5"
          >
            {/* dynamic statistics block */}
            <div className="space-y-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Your Spending Percentages</h3>
              
              {categoryPercentages.length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-400">
                  Log some expenses first to see category percentage breakdown.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {categoryPercentages.map((item, idx) => (
                    <div 
                      key={idx} 
                      className="p-3 bg-slate-50/50 border border-slate-100 hover:border-slate-200 rounded-xl flex items-center justify-between transition-all"
                    >
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-700 text-xs">{item.category}</span>
                        <p className="text-[10px] text-slate-400 font-medium">Spent: ${item.amount.toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                          {item.percent.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Advisor Says customized advice card */}
            <div className="bg-gradient-to-br from-indigo-50/30 to-violet-50/20 border border-indigo-100/50 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-950 font-bold text-xs">
                  <PiggyBank className="w-4 h-4 text-indigo-600" />
                  <span>Personalized Savings Coach</span>
                </div>
                <button
                  onClick={generateAiAdvice}
                  disabled={isGeneratingAdvice}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-indigo-600/10 cursor-pointer transition-colors"
                >
                  {isGeneratingAdvice ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Analyzing Ledger...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      {aiAdvice ? "Re-Analyze Ledger" : "Generate Coach Diagnosis"}
                    </>
                  )}
                </button>
              </div>

              {/* Advice rendering space */}
              {aiAdvice ? (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }}
                  className="text-xs text-slate-700 leading-relaxed bg-white border border-slate-100 p-4 rounded-xl"
                >
                  {aiAdvice}
                </motion.div>
              ) : !isGeneratingAdvice && (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Click the button above to securely analyze your full transaction ledger. Gemini will diagnose your top expenses and construct a custom action plan.
                </p>
              )}

              {adviceError && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-[11px] text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{adviceError}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 2: AI Price Search Finder */}
        {activeSubTab === "price-search" && (
          <motion.div
            key="price-search-panel"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-5"
          >
            {/* Search Input bar */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search an item, bill, or service... (e.g. Starbucks, Wifi, Gym)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handlePriceSearch()}
                    className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium text-xs bg-slate-50/40 focus:bg-white transition-colors"
                  />
                </div>
                
                <div className="flex gap-2">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as ExpenseCategory)}
                    className="pl-3 pr-8 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-semibold text-xs bg-slate-50/40 focus:bg-white transition-colors"
                  >
                    <option value="Food & Dining">Food & Dining</option>
                    <option value="Groceries">Groceries</option>
                    <option value="Shopping">Shopping</option>
                    <option value="Travel & Transport">Travel & Transport</option>
                    <option value="Utilities & Bills">Utilities & Bills</option>
                    <option value="Entertainment">Entertainment</option>
                    <option value="Health & Wellness">Health & Wellness</option>
                    <option value="Education">Education</option>
                    <option value="Other">Other</option>
                  </select>

                  <button
                    onClick={() => handlePriceSearch()}
                    disabled={isSearching || !searchQuery.trim()}
                    className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    Search
                  </button>
                </div>
              </div>

              {/* Fast Pills Suggestions */}
              <div className="flex items-center gap-2 flex-wrap text-[10px]">
                <span className="text-slate-400 font-semibold">Try searching:</span>
                {suggestedSearches.map((pill, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSearchQuery(pill.label);
                      setSelectedCategory(pill.category);
                      handlePriceSearch(pill.label);
                    }}
                    className="bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 px-2.5 py-1 rounded-md cursor-pointer transition-colors"
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Error state */}
            {searchError && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-[11px] text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{searchError}</span>
              </div>
            )}

            {/* Searching indicator */}
            {isSearching && (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-3 bg-slate-50/50 rounded-2xl border border-slate-100">
                <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">Gemini Pricing Analysis Engine</p>
                  <p className="text-[11px] text-slate-400">Scouring typical rates, subscription levels, and generic brand swap points...</p>
                </div>
              </div>
            )}

            {/* Search result display card */}
            {searchResult && !isSearching && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-5"
              >
                {/* Math reduction banner block */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-slate-200/60 shadow-xs">
                  <div className="space-y-0.5 border-b sm:border-b-0 sm:border-r border-slate-100 pb-2.5 sm:pb-0">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Original Typical Cost</span>
                    <p className="text-base font-bold text-slate-700">${searchResult.originalEstimatedCost.toFixed(2)}</p>
                  </div>
                  
                  <div className="space-y-0.5 border-b sm:border-b-0 sm:border-r border-slate-100 pb-2.5 sm:pb-0 sm:pl-2">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Alternative / Target Cost</span>
                    <p className="text-base font-bold text-emerald-600">${searchResult.cheaperPrice.toFixed(2)}</p>
                  </div>

                  <div className="space-y-0.5 sm:pl-2">
                    <span className="text-[10px] text-indigo-500 font-semibold uppercase tracking-wider">Potential Savings</span>
                    <p className="text-base font-extrabold text-indigo-600 flex items-center gap-1">
                      <TrendingDown className="w-4 h-4 text-indigo-500" />
                      ${searchResult.potentialSavings.toFixed(2)} ({Math.round(searchResult.savingsPercentage)}% off)
                    </p>
                  </div>
                </div>

                {/* Reduction option highlights */}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Recommended Cheaper Alternative</span>
                  <div className="p-3 bg-emerald-50 text-emerald-950 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
                    <span className="font-bold">{searchResult.cheaperAlternativeName}</span>
                    <span className="text-[10px] bg-emerald-600 text-white font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Optimal Choice
                    </span>
                  </div>
                </div>

                {/* Specific strategies advice list */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1 text-slate-700 font-bold text-xs">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    <span>How to Reduce This Expense:</span>
                  </div>

                  <ul className="space-y-2 text-xs">
                    {searchResult.tips.map((tip, idx) => (
                      <li key={idx} className="flex gap-2.5 text-slate-600 bg-white p-3 rounded-lg border border-slate-150">
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}

            {!searchResult && !isSearching && (
              <div className="py-8 text-center text-slate-400 text-xs bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center space-y-2">
                <HelpCircle className="w-7 h-7 text-slate-350" />
                <span>Search for a subscription, product, grocery item, or service to uncover cost-reduction tactics.</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
