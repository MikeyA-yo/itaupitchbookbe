import { spawn } from "node:child_process";
import * as path from "node:path";
import * as fs from "node:fs";
/**
 * Spawns the Python script to generate a PowerPoint deck.
 * Sends payload via stdin, receives result via stdout.
 */
export async function generateDeck(payload) {
    return new Promise((resolve) => {
        const scriptPath = path.resolve(process.cwd(), "engine", "generate_deck.py");
        // Check if script exists
        if (!fs.existsSync(scriptPath)) {
            resolve({
                success: false,
                error: `Python script not found at: ${scriptPath}`,
            });
            return;
        }
        const pythonProcess = spawn("python", [scriptPath], {
            cwd: process.cwd(),
        });
        let stdout = "";
        let stderr = "";
        pythonProcess.stdout.on("data", (data) => {
            stdout += data.toString();
        });
        pythonProcess.stderr.on("data", (data) => {
            stderr += data.toString();
        });
        pythonProcess.on("close", (code) => {
            if (code === 0) {
                try {
                    const result = JSON.parse(stdout.trim());
                    resolve({
                        success: true,
                        outputPath: result.outputPath,
                    });
                }
                catch {
                    resolve({
                        success: true,
                        outputPath: stdout.trim(),
                    });
                }
            }
            else {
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
