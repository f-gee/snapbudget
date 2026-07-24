import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Set up JSON body parser with increased limit to support image uploads
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ limit: "12mb", extended: true }));

// Lazy-initialize Gemini SDK to prevent crash on startup if key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required but not configured. Please add it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// OCR / Receipt Parser API Endpoint
app.post("/api/ocr", async (req, res) => {
  try {
    const { image, mimeType } = req.body;

    if (!image || !mimeType) {
      return res.status(400).json({ error: "Missing image data or mimeType" });
    }

    // Clean base64 string if it contains prefix
    const cleanBase64 = image.includes(",") ? image.split(",")[1] : image;

    const ai = getGeminiClient();

    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: cleanBase64,
      },
    };

    const textPart = {
      text: `Analyze this receipt or invoice. Extract the transaction date, total amount, currency, merchant/vendor name, best matching expense category, and a brief description summarizing the purchase. Return this as structured JSON data matching the requested schema. If details are blurry or missing, make your best professional guess based on the receipt context.`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: {
              type: Type.NUMBER,
              description: "The total cost/amount listed on the receipt (e.g. 24.50). Do not include currency symbols here. Set to 0.00 if unable to find any amount."
            },
            currency: {
              type: Type.STRING,
              description: "The currency symbol or code, e.g., '$', 'USD', 'EUR'. Default is '$'."
            },
            date: {
              type: Type.STRING,
              description: "The transaction date formatted strictly as YYYY-MM-DD. If year is missing, assume the year is 2026. If date is not found or unreadable, return current date '2026-07-19'."
            },
            merchant: {
              type: Type.STRING,
              description: "The store, merchant, or vendor name (e.g. 'Starbucks', 'Walmart', 'Shell'). If unknown, return 'Unknown Vendor'."
            },
            category: {
              type: Type.STRING,
              description: "The best expense category fit. Must be exactly one of: 'Food & Dining', 'Groceries', 'Shopping', 'Travel & Transport', 'Utilities & Bills', 'Entertainment', 'Health & Wellness', 'Education', 'Other'."
            },
            description: {
              type: Type.STRING,
              description: "A summary sentence of items bought (e.g., 'Weekly grocery shopping including milk, bread, produce')."
            },
            confidence: {
              type: Type.NUMBER,
              description: "A number from 0 to 100 representing your accuracy confidence based on the visual clarity of the text."
            }
          },
          required: ["amount", "date", "merchant", "category", "description", "confidence"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No response text returned from Gemini API");
    }

    const parsedData = JSON.parse(resultText.trim());
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Receipt parsing error:", error);
    return res.status(500).json({
      error: "Failed to parse receipt image",
      details: error.message || String(error)
    });
  }
});

// Price Research & Savings Suggestions Endpoint
app.post("/api/price-search", async (req, res) => {
  try {
    const { query, category } = req.body;
    if (!query) {
      return res.status(400).json({ error: "Missing search query" });
    }

    const ai = getGeminiClient();
    const prompt = `You are an expert personal finance optimizer and market researcher.
The user is looking to find out if they are paying too much or can find a better price for: "${query}" (category: "${category || 'General'}").
Analyze current market rates, discount clubs, typical subscription plans, generic brand options, or bill negotiation options.
Determine a realistic, lower-cost alternative, estimate the typical price of both the original and the alternative, calculate potential savings, and list 3-4 specific, actionable tips or negotiation strategies.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalEstimatedCost: {
              type: Type.NUMBER,
              description: "Estimated cost of the original item/service (e.g., 85.00). If the query includes a price or refers to a typical service, estimate it."
            },
            cheaperAlternativeName: {
              type: Type.STRING,
              description: "The name of a cheaper alternative option, vendor, generic alternative, or specific strategy (e.g. 'Switch to Mint Mobile Prepaid', 'Trader Joe's store brand', 'Comcast internet contract negotiation')."
            },
            cheaperPrice: {
              type: Type.NUMBER,
              description: "The estimated price of the cheaper alternative option."
            },
            potentialSavings: {
              type: Type.NUMBER,
              description: "The estimated amount saved (original cost minus cheaper price)."
            },
            savingsPercentage: {
              type: Type.NUMBER,
              description: "The percentage saved relative to the original cost."
            },
            tips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3-4 specific, actionable strategies, discount tricks, coupons, or negotiation tips for this query."
            }
          },
          required: ["originalEstimatedCost", "cheaperAlternativeName", "cheaperPrice", "potentialSavings", "savingsPercentage", "tips"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No response text returned from Gemini API");
    }

    const parsedData = JSON.parse(resultText.trim());
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Price search error:", error);
    return res.status(500).json({
      error: "Failed to perform price search",
      details: error.message || String(error)
    });
  }
});

// AI Savings Advice Analysis Endpoint
app.post("/api/savings-advice", async (req, res) => {
  try {
    const { expenses, budget } = req.body;

    const ai = getGeminiClient();
    const prompt = `You are a certified financial planner and budget optimizer.
Analyze the user's spending ledger and monthly budget targets.
Expenses Ledger: ${JSON.stringify(expenses || [])}
Monthly Budget Configuration: ${JSON.stringify(budget || {})}

Provide a highly personalized, friendly, and expert financial diagnosis in exactly 3-4 concise, impactful sentences.
- Specifically mention their largest category spend and any over budget categories (e.g., "x% of your expenses were Food & Dining...").
- Call out specific merchants they spent the most at (e.g., Whole Foods, Starbucks, Comcast) with tailored, friendly advice.
- Give a highly practical challenge (e.g., "We challenge you to a 5-day coffee-making challenge to save $35, or call Comcast to request their latest promo rate").
Keep it action-oriented, personalized, and engaging. Avoid generic boilerplate.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    return res.json({ advice: response.text || "You are tracking your budget wonderfully! Keep uploading receipts to build your personalized savings analysis." });
  } catch (error: any) {
    console.error("Savings advice error:", error);
    return res.status(500).json({
      error: "Failed to generate savings advice",
      details: error.message || String(error)
    });
  }
});

// Setup Vite Dev Server / Static files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
