import { useState, useRef, DragEvent, ChangeEvent, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  Image as ImageIcon, 
  FileText, 
  Loader2, 
  Check, 
  AlertCircle, 
  Sparkles,
  RefreshCw,
  HelpCircle,
  Clock,
  Briefcase,
  Camera,
  CameraOff
} from "lucide-react";
import { Expense, ExpenseCategory } from "../types";

interface ReceiptScannerProps {
  onAddExpense: (expense: Omit<Expense, "id" | "createdAt">) => void;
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

const SCAN_MESSAGES = [
  "Uploading receipt image...",
  "Applying computer vision OCR layer...",
  "Extracting transaction totals & taxes...",
  "Identifying merchant brand and category...",
  "Applying structured financial schema mapping...",
  "Finalizing high-confidence data structure..."
];

export default function ReceiptScanner({ onAddExpense }: ReceiptScannerProps) {
  const [dragActive, setDragActive] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessageIndex, setScanMessageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  // Stored parsing result for review
  const [parsedResult, setParsedResult] = useState<{
    amount: number;
    currency: string;
    date: string;
    merchant: string;
    category: ExpenseCategory;
    description: string;
    confidence: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const messageIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (messageIntervalRef.current) {
        clearInterval(messageIntervalRef.current);
      }
    };
  }, []);

  // Cycle scanning messages
  const startMessageCycle = () => {
    setScanMessageIndex(0);
    messageIntervalRef.current = setInterval(() => {
      setScanMessageIndex((prev) => (prev + 1) % SCAN_MESSAGES.length);
    }, 2000);
  };

  const stopMessageCycle = () => {
    if (messageIntervalRef.current) {
      clearInterval(messageIntervalRef.current);
      messageIntervalRef.current = null;
    }
  };

  const processFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPG, or WEBP).");
      return;
    }

    setError(null);
    setParsedResult(null);

    // Create browser preview
    const objectUrl = URL.createObjectURL(file);
    setImagePreview(objectUrl);
    setIsScanning(true);
    startMessageCycle();

    try {
      // Read file as base64
      const base64 = await fileToBase64(file);
      
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image: base64,
          mimeType: file.type,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.details || errData.error || "Failed to scan receipt");
      }

      const parsed = await response.json();
      setParsedResult({
        amount: parsed.amount || 0.00,
        currency: parsed.currency || "$",
        date: parsed.date || new Date().toISOString().split("T")[0],
        merchant: parsed.merchant || "Unknown Merchant",
        category: (parsed.category as ExpenseCategory) || "Other",
        description: parsed.description || "Parsed Receipt",
        confidence: parsed.confidence || 80,
      });

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while communicating with the scanning service.");
    } finally {
      setIsScanning(false);
      stopMessageCycle();
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("FileReader result was not a string"));
        }
      };
      reader.onerror = (error) => reject(error);
    });
  };

  // Drag and Drop handlers
  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const triggerNativeCamera = () => {
    nativeCameraInputRef.current?.click();
  };

  // Edit / Confirm Scan Output handlers
  const handleFieldChange = (field: string, value: any) => {
    if (!parsedResult) return;
    setParsedResult({
      ...parsedResult,
      [field]: value,
    });
  };

  const handleConfirmAdd = () => {
    if (!parsedResult) return;
    
    onAddExpense({
      amount: Number(parsedResult.amount),
      currency: parsedResult.currency,
      date: parsedResult.date,
      merchant: parsedResult.merchant,
      category: parsedResult.category,
      description: parsedResult.description,
      receiptImage: imagePreview || undefined,
      isAiParsed: true,
      confidence: parsedResult.confidence,
    });

    // Reset component state
    setImagePreview(null);
    setParsedResult(null);
    setError(null);
  };

  const handleReset = () => {
    setImagePreview(null);
    setParsedResult(null);
    setError(null);
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-800 tracking-tight flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-500" />
          AI Receipt Smart-Scan
        </h2>
        <p className="text-xs text-slate-500">
          Upload a receipt file or capture a direct live stream photo to auto-extract transaction details instantly.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Upload or Camera selection */}
        {!imagePreview && !isScanning && !parsedResult && (
          <div className="space-y-4">
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={triggerFileInput}
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[200px] ${
                dragActive 
                  ? "border-indigo-500 bg-indigo-50/40" 
                  : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50/40"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInput}
                className="hidden"
              />
              <input
                ref={nativeCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileInput}
                className="hidden"
              />
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl mb-4 transition-transform hover:scale-105">
                <Upload className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                Drag & Drop Receipt Photo
              </p>
              <p className="text-xs text-slate-400 mt-1">
                or click to browse from files
              </p>
            </motion.div>

            {/* Simple Camera Action Option */}
            <button
              type="button"
              onClick={triggerNativeCamera}
              className="w-full py-3.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-98"
            >
              <Camera className="w-4.5 h-4.5 text-indigo-100" />
              <span>Take Photo of Receipt</span>
            </button>

            <div className="flex gap-4 justify-center text-[10px] text-slate-400 font-medium bg-slate-50 py-1.5 px-3.5 rounded-full border border-slate-100 w-fit mx-auto">
              <span>Supports PNG, JPG, WEBP</span>
              <span>•</span>
              <span>Fast AI Extraction</span>
            </div>
          </div>
        )}

        {/* Step 2: Scanning Loading Overlay */}
        {isScanning && (
          <motion.div
            key="scanning"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-10 space-y-5"
          >
            <div className="relative w-44 h-56 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Receipt scanning"
                  className="w-full h-full object-cover opacity-60"
                  referrerPolicy="no-referrer"
                />
              )}
              {/* Virtual Scanner Laser Beam */}
              <motion.div
                initial={{ top: "0%" }}
                animate={{ top: "100%" }}
                transition={{
                  repeat: Infinity,
                  repeatType: "reverse",
                  duration: 2.2,
                  ease: "easeInOut",
                }}
                className="absolute left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_10px_#6366f1]"
              />
              <div className="absolute inset-0 bg-indigo-900/10" />
            </div>

            <div className="text-center space-y-1 w-full max-w-xs">
              <div className="flex items-center justify-center space-x-2">
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                <span className="text-xs font-semibold text-slate-700">Gemini OCR Engine</span>
              </div>
              
              {/* Animated scanning text transition */}
              <div className="h-6 overflow-hidden relative">
                <motion.p
                  key={scanMessageIndex}
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -20, opacity: 0 }}
                  className="text-[11px] text-slate-500 font-medium"
                >
                  {SCAN_MESSAGES[scanMessageIndex]}
                </motion.p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Error State */}
        {error && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-5 bg-rose-50 border border-rose-100 rounded-2xl flex flex-col items-center justify-center text-center space-y-3"
          >
            <div className="p-2.5 bg-rose-100 text-rose-600 rounded-full">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-rose-800">OCR Scan Failed</p>
              <p className="text-[11px] text-rose-700 leading-relaxed max-w-sm">
                {error}
              </p>
            </div>
            <button
              onClick={handleReset}
              className="text-xs font-semibold text-indigo-600 bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-xs hover:bg-slate-50 transition-colors"
            >
              Try Uploading Again
            </button>
          </motion.div>
        )}

        {/* Step 3: Parse Result Review Form */}
        {parsedResult && !isScanning && (
          <motion.div
            key="review"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-5"
          >
            <div className="bg-indigo-50/50 rounded-xl p-3 border border-indigo-100 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2 text-indigo-900 font-medium">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>AI extraction parsed!</span>
              </div>
              <div className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                {parsedResult.confidence}% match confidence
              </div>
            </div>

            {/* Side-by-side Layout: Image on left, fields on right */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              
              {/* Receipt Thumbnail column */}
              <div className="md:col-span-4 space-y-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Source Receipt</p>
                <div className="relative w-full aspect-3/4 bg-slate-50 rounded-xl border border-slate-100 overflow-hidden shadow-xs flex items-center justify-center group">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Source receipt thumbnail"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <button
                  onClick={handleReset}
                  className="w-full text-[10px] font-semibold text-slate-500 hover:text-indigo-600 hover:bg-slate-50 py-1.5 rounded-lg border border-slate-150 transition-colors flex items-center justify-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Rescan Different Receipt
                </button>
              </div>

              {/* Form inputs column */}
              <div className="md:col-span-8 grid grid-cols-2 gap-4 text-xs">
                {/* Merchant Name */}
                <div className="col-span-2 space-y-1">
                  <label className="font-semibold text-slate-500 block">Merchant Name</label>
                  <input
                    type="text"
                    value={parsedResult.merchant}
                    onChange={(e) => handleFieldChange("merchant", e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50 focus:bg-white transition-colors text-slate-800"
                    placeholder="Merchant name"
                  />
                </div>

                {/* Amount */}
                <div className="space-y-1">
                  <label className="font-semibold text-slate-500 block">Amount ({parsedResult.currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={parsedResult.amount}
                    onChange={(e) => handleFieldChange("amount", parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-bold bg-slate-50 focus:bg-white transition-colors text-slate-800"
                    placeholder="Total amount"
                  />
                </div>

                {/* Date */}
                <div className="space-y-1">
                  <label className="font-semibold text-slate-500 block">Transaction Date</label>
                  <input
                    type="date"
                    value={parsedResult.date}
                    onChange={(e) => handleFieldChange("date", e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50 focus:bg-white transition-colors text-slate-800"
                  />
                </div>

                {/* Category */}
                <div className="col-span-2 space-y-1">
                  <label className="font-semibold text-slate-500 block">Spend Category</label>
                  <select
                    value={parsedResult.category}
                    onChange={(e) => handleFieldChange("category", e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50 focus:bg-white transition-colors text-slate-800"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description */}
                <div className="col-span-2 space-y-1">
                  <label className="font-semibold text-slate-500 block">Description / Notes</label>
                  <textarea
                    rows={2}
                    value={parsedResult.description}
                    onChange={(e) => handleFieldChange("description", e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium bg-slate-50 focus:bg-white transition-colors text-slate-800 resize-none"
                    placeholder="Describe item purchases or context..."
                  />
                </div>
              </div>

            </div>

            {/* Confirm Actions row */}
            <div className="flex gap-3 justify-end border-t border-slate-100 pt-4 mt-2">
              <button
                onClick={handleReset}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 rounded-xl transition-colors border border-slate-200"
              >
                Discard
              </button>
              <button
                onClick={handleConfirmAdd}
                className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs hover:shadow-md transition-all flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                Confirm & Add Expense
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
