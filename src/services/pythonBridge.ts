import { spawn } from "node:child_process";
import * as path from "node:path";
import * as fs from "node:fs";
import "dotenv/config"

export interface DeckGenerationPayload {
    company: {
        id: string;
        name: string;
        sector: string;
        financials: unknown;
        valuation: unknown;
        keyMetrics: unknown;
    };
    narratives: {
        executive_summary: string;
        investment_thesis: string;
        market_overview: string;
    };
    branding: {
        profile: "itau_internal" | "client_external";
        logoPath?: string;
    };
    template: string;
    outputFilename: string;
}

export interface DeckGenerationResult {
    success: boolean;
    outputPath?: string;
    error?: string;
}

/**
 * Spawns the Python script to generate a PowerPoint deck.
 * Sends payload via stdin, receives result via stdout.
 */
export async function generateDeck(
    payload: DeckGenerationPayload
): Promise<DeckGenerationResult> {
    return new Promise((resolve) => {
        const scriptPath = path.resolve(
            process.cwd(),
            "engine",
            "generate_deck.py"
        );

        // Check if script exists
        if (!fs.existsSync(scriptPath)) {
            resolve({
                success: false,
                error: `Python script not found at: ${scriptPath}`,
            });
            return;
        }

        // Use explicit Python path to ensure correct environment
        const pythonPath = process.env.PYTHON_PATH || "C:\\Python313\\python.exe";

        console.log("[PythonBridge] Starting deck generation...");
        console.log("[PythonBridge] Python path:", pythonPath);
        console.log("[PythonBridge] Script path:", scriptPath);
        console.log("[PythonBridge] CWD:", process.cwd());

        const pythonProcess = spawn(pythonPath, [scriptPath], {
            cwd: process.cwd(),
            env: { ...process.env }, // Inherit environment variables
        });

        let stdout = "";
        let stderr = "";

        pythonProcess.stdout.on("data", (data: Buffer) => {
            const text = data.toString();
            console.log("[PythonBridge] stdout:", text);
            stdout += text;
        });

        pythonProcess.stderr.on("data", (data: Buffer) => {
            const text = data.toString();
            console.log("[PythonBridge] stderr:", text);
            stderr += text;
        });

        pythonProcess.on("close", (code) => {
            if (code === 0) {
                try {
                    const result = JSON.parse(stdout.trim());
                    resolve({
                        success: true,
                        outputPath: result.outputPath,
                    });
                } catch {
                    resolve({
                        success: true,
                        outputPath: stdout.trim(),
                    });
                }
            } else {
                resolve({
                    success: false,
                    error: stderr || `Python process exited with code ${code}`,
                });
            }
        });

        pythonProcess.on("error", (err) => {
            resolve({
                success: false,
                error: `Failed to spawn Python process: ${err.message}`,
            });
        });

        // Send payload to Python script via stdin
        pythonProcess.stdin.write(JSON.stringify(payload));
        pythonProcess.stdin.end();
    });
}
