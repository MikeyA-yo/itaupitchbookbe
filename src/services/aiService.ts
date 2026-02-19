import { GoogleGenAI } from "@google/genai";
import "dotenv/config"

// Initialize Gemini client - gets API key from GEMINI_API_KEY env variable
const ai = new GoogleGenAI({});

export type NarrativeType = "executive_summary" | "investment_thesis" | "market_overview";

export interface CompanyData {
  id: string;
  name: string;
  sector: string;
  region: string;
  description: string;
  financials: {
    currency: string;
    lastFiscalYear: number;
    revenue: Array<{ year: number; value: number }>;
    ebitda: Array<{ year: number; value: number }>;
    ebitdaMargin: Array<{ year: number; value: number }>;
  };
  valuation: {
    evEbitda: number;
    enterpriseValue: number;
    equityValue: number;
  };
  keyMetrics: Record<string, unknown>;
  investmentHighlights: string[];
}

const PROMPTS: Record<NarrativeType, (company: CompanyData) => string> = {
  executive_summary: (company) => `
You are a senior investment banker at Itau BBA preparing an M&A sell-side pitchbook.
Write a concise executive summary (2-3 paragraphs) for ${company.name}.

Company Details:
- Sector: ${company.sector}
- Region: ${company.region}
- Description: ${company.description}
- Latest Revenue: ${company.financials.revenue.at(-1)?.value} ${company.financials.currency} million
- Latest EBITDA: ${company.financials.ebitda.at(-1)?.value} ${company.financials.currency} million
- EBITDA Margin: ${company.financials.ebitdaMargin.at(-1)?.value}%
- EV/EBITDA Multiple: ${company.valuation.evEbitda}x

Key Highlights:
${company.investmentHighlights.map((h) => `- ${h}`).join("\n")}

Write in a professional, investment banking tone. Focus on value creation and strategic positioning.

IMPORTANT: Output plain text only. Do NOT use markdown formatting (no asterisks, hashtags, bullet points with dashes, or any special characters for formatting). Write clean, readable prose.
`,

  investment_thesis: (company) => `
You are a senior investment banker at Itau BBA preparing an M&A sell-side pitchbook.
Write a compelling investment thesis (3-4 bullet points with explanations) for ${company.name}.

Company Details:
- Sector: ${company.sector}
- Region: ${company.region}
- Latest Revenue: ${company.financials.revenue.at(-1)?.value} ${company.financials.currency} million
- Revenue CAGR: Calculate from ${company.financials.revenue[0]?.value} to ${company.financials.revenue.at(-1)?.value}
- Latest EBITDA Margin: ${company.financials.ebitdaMargin.at(-1)?.value}%
- EV/EBITDA Multiple: ${company.valuation.evEbitda}x

Key Highlights:
${company.investmentHighlights.map((h) => `- ${h}`).join("\n")}

Format each bullet point as: [Theme]: [2-3 sentence explanation]
Focus on: market leadership, growth trajectory, operational excellence, and strategic value to acquirers.

IMPORTANT: Output plain text only. Do NOT use markdown formatting (no asterisks, hashtags, or special characters). Use simple numbered lists (1. 2. 3.) if needed, but no markdown syntax.
`,

  market_overview: (company) => `
You are a senior investment banker at Itau BBA preparing an M&A sell-side pitchbook.
Write a brief market overview (2 paragraphs) for the ${company.sector} sector in ${company.region}.

Context: This is for a sell-side M&A pitch for ${company.name}.

Include:
- Market size and growth trends
- Key industry dynamics and competitive landscape
- Relevant macro factors (commodity prices, trade, sustainability)
- Why this is an attractive sector for M&A activity

Write in a professional, data-driven investment banking tone.

IMPORTANT: Output plain text only. Do NOT use markdown formatting (no asterisks, hashtags, bullet points with dashes, or any special characters for formatting). Write clean, readable prose.
`,
};

export async function generateNarrative(
  company: CompanyData,
  narrativeType: NarrativeType
): Promise<string> {
  const prompt = PROMPTS[narrativeType](company);

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text ?? "";
}

export async function generateAllNarratives(
  company: CompanyData
): Promise<Record<NarrativeType, string>> {
  const [executiveSummary, investmentThesis, marketOverview] = await Promise.all([
    generateNarrative(company, "executive_summary"),
    generateNarrative(company, "investment_thesis"),
    generateNarrative(company, "market_overview"),
  ]);

  return {
    executive_summary: executiveSummary,
    investment_thesis: investmentThesis,
    market_overview: marketOverview,
  };
}
