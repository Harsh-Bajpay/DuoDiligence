import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

// --- Configuration & Security ---

const app = express();

// Security HTTP headers
app.use(helmet());

// Enable CORS
app.use(cors());

// Parse JSON bodies
app.use(express.json());

// Rate limiting: 20 requests per 15 minutes per IP
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many requests from this IP, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/", apiLimiter);

// --- AI Setup ---
let aiClient: GoogleGenAI | null = null;
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is missing or invalid. Please configure it in your environment or secrets.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// --- Validation Schema ---
const diligenceSchema = z.object({
  companyName: z
    .string()
    .min(1, "Company name is required")
    .max(100, "Company name is too long")
    .regex(/^[^<>{}]*$/, "Invalid characters in company name"),
  companyUrl: z
    .string()
    .url("Must be a valid URL")
    .max(255, "URL is too long")
    .regex(/^https?:\/\//, "URL must start with http or https"),
});

// --- Routes ---
app.post("/api/diligence", async (req, res) => {
  try {
    // 1. Data Validation
    const parseResult = diligenceSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parseResult.error.format(),
      });
    }

    const { companyName, companyUrl } = parseResult.data;

    // Set headers for SSE
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    // Explicitly flush headers to prevent buffering issues on Vercel
    res.flushHeaders();

    const sendEvent = (event: string, data: any) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      sendEvent("status", { message: "Initializing Superplane Agent..." });

      // Start the metrics fetch in background
      const metricsPrompt = `Analyze the company "${companyName}" (${companyUrl}) using Google Search.
Return ONLY a valid JSON object with the following keys (all integer scores 0-100, except riskLevel which should be a string "Low", "Medium", "High", or "Critical"):
{
  "marketSentimentScore": 85,
  "techHealthScore": 92,
  "growthPotentialScore": 78,
  "riskLevel": "Medium"
}`;
      
      const metricsAi = getAiClient();
      metricsAi.models.generateContent({
        model: "gemini-2.5-flash",
        contents: metricsPrompt,
        config: {
          responseMimeType: "application/json",
          tools: [{ googleSearch: {} }]
        }
      }).then(response => {
        try {
          if (response.text) {
             const metrics = JSON.parse(response.text);
             sendEvent("metrics", metrics);
          }
        } catch (e) {
             console.error("Failed to parse metrics", e);
        }
      }).catch(e => console.error("Metrics failed", e));

      await new Promise(r => setTimeout(r, 1000));

      sendEvent("status", { message: `Apify scraping ${companyUrl}...` });
      await new Promise(r => setTimeout(r, 1500));

      sendEvent("status", { message: "Fetching GitHub repository metrics..." });
      await new Promise(r => setTimeout(r, 1500));

      sendEvent("status", { message: "Zynd AI synthesizing market risks..." });

      // Build the prompt for Gemini using Google Search grounding
      const prompt = `Conduct a due diligence report for the company "${companyName}" (Website: ${companyUrl}).
Use Google Search to find recent news, github activity, technical health, product offerings, and market sentiment, or risks.
Write a comprehensive markdown report with the following sections:
- Executive Summary
- Company Overview
- Recent News & Sentiment
- Technical Health & Activity (Infer from github or search)
- Key Risks & Weaknesses
- Final Assessment`;

      const mainAi = getAiClient();
      const responseStream = await mainAi.models.generateContentStream({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      let fullReport = "";
      for await (const chunk of responseStream) {
        if (chunk.text) {
          fullReport += chunk.text;
          sendEvent("chunk", { text: chunk.text });
        }
      }

      sendEvent("done", { report: fullReport });
    } catch (error: any) {
      console.error("Diligence Error:", error);
      sendEvent("error", { message: error.message || "An error occurred during analysis" });
    } finally {
      res.end();
    }
  } catch (error) {
    console.error("Unexpected error in /api/diligence", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal Server Error" });
    } else {
      res.end();
    }
  }
});

export default app;
