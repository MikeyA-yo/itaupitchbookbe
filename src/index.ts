import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import api from "./routes.js";
import "dotenv/config"

const app = new Hono();

// Middleware
app.use("*", logger());
app.use(
  "*",
  cors({
    origin: ["http://localhost:3001", "http://localhost:5173"], // Frontend dev servers
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

// Health check
app.get("/", (c) => {
  return c.json({
    status: "ok",
    service: "Pitchbook Generation Engine",
    version: "1.0.0",
  });
});

// Mount API routes
app.route("/api", api);

// Start server
const port = parseInt(process.env.PORT || "3000", 10);

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Pitchbook Backend running on http://localhost:${info.port}`);
    console.log(`API endpoints: http://localhost:${info.port}/api`);
  }
);
