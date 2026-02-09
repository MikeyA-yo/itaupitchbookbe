import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import {
    generateNarrative,
    generateAllNarratives,
    type CompanyData,
    type NarrativeType,
} from "./services/aiService.js";
import { generateDeck, type DeckGenerationPayload } from "./services/pythonBridge.js";

const api = new Hono();

// Helper to load company data
function loadCompanyData(companyId: string): CompanyData | null {
    const filePath = path.resolve(
        process.cwd(),
        "data",
        `company_${companyId}.json`
    );

    if (!fs.existsSync(filePath)) {
        return null;
    }

    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content) as CompanyData;
}

// Helper to list available companies
function listCompanies(): string[] {
    const dataDir = path.resolve(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
        return [];
    }

    return fs
        .readdirSync(dataDir)
        .filter((f) => f.startsWith("company_") && f.endsWith(".json"))
        .map((f) => f.replace("company_", "").replace(".json", ""));
}

// ============ ROUTES ============

// GET /api/companies - List all available companies
api.get("/companies", (c) => {
    const companies = listCompanies();
    return c.json({ companies });
});

// GET /api/companies/:id - Get full company data
api.get("/companies/:id", (c) => {
    const companyId = c.req.param("id");
    const company = loadCompanyData(companyId);

    if (!company) {
        return c.json({ error: `Company '${companyId}' not found` }, 404);
    }

    return c.json(company);
});

// POST /api/generate-narrative - Generate AI narrative for a company
const narrativeSchema = z.object({
    companyId: z.string(),
    narrativeType: z.enum(["executive_summary", "investment_thesis", "market_overview"]),
});

api.post("/generate-narrative", zValidator("json", narrativeSchema), async (c) => {
    const { companyId, narrativeType } = c.req.valid("json");

    const company = loadCompanyData(companyId);
    if (!company) {
        return c.json({ error: `Company '${companyId}' not found` }, 404);
    }

    try {
        const narrative = await generateNarrative(company, narrativeType as NarrativeType);
        return c.json({ narrative, narrativeType, companyId });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return c.json({ error: `Failed to generate narrative: ${message}` }, 500);
    }
});

// POST /api/generate-all-narratives - Generate all narratives for a company
const allNarrativesSchema = z.object({
    companyId: z.string(),
});

api.post("/generate-all-narratives", zValidator("json", allNarrativesSchema), async (c) => {
    const { companyId } = c.req.valid("json");

    const company = loadCompanyData(companyId);
    if (!company) {
        return c.json({ error: `Company '${companyId}' not found` }, 404);
    }

    try {
        const narratives = await generateAllNarratives(company);
        return c.json({ narratives, companyId });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return c.json({ error: `Failed to generate narratives: ${message}` }, 500);
    }
});

// POST /api/generate-deck - Generate PowerPoint deck
const deckSchema = z.object({
    companyId: z.string(),
    narratives: z.object({
        executive_summary: z.string(),
        investment_thesis: z.string(),
        market_overview: z.string(),
    }),
    branding: z.object({
        profile: z.enum(["itau_internal", "client_external"]),
        logoPath: z.string().optional(),
    }),
    template: z.string().default("ma_template"),
});

api.post("/generate-deck", zValidator("json", deckSchema), async (c) => {
    const { companyId, narratives, branding, template } = c.req.valid("json");

    const company = loadCompanyData(companyId);
    if (!company) {
        return c.json({ error: `Company '${companyId}' not found` }, 404);
    }

    const payload: DeckGenerationPayload = {
        company: {
            id: company.id,
            name: company.name,
            sector: company.sector,
            financials: company.financials,
            valuation: company.valuation,
            keyMetrics: company.keyMetrics,
        },
        narratives,
        branding,
        template,
        outputFilename: `${company.id}_pitchbook_${Date.now()}.pptx`,
    };

    const result = await generateDeck(payload);

    if (!result.success) {
        return c.json({ error: result.error }, 500);
    }

    return c.json({
        success: true,
        outputPath: result.outputPath,
        downloadUrl: `/api/download/${path.basename(result.outputPath || "")}`,
    });
});

// GET /api/download/:filename - Download generated deck
api.get("/download/:filename", (c) => {
    const filename = c.req.param("filename");
    const outputDir = path.resolve(process.cwd(), "output");
    const filePath = path.join(outputDir, filename);

    if (!fs.existsSync(filePath)) {
        return c.json({ error: "File not found" }, 404);
    }

    const file = fs.readFileSync(filePath);
    return new Response(file, {
        headers: {
            "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "Content-Disposition": `attachment; filename="${filename}"`,
        },
    });
});

export default api;
