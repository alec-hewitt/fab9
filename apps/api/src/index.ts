import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { partRoutes } from "./routes/parts";
import { bomRoutes } from "./routes/boms";

const app = new Hono().basePath("/api");

app.use("*", logger());
app.use("*", cors({ origin: "http://localhost:3000" }));

app.get("/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));

app.route("/parts", partRoutes);
app.route("/boms", bomRoutes);

console.log("fab9 API running on http://localhost:4000");

export default {
  port: 4000,
  fetch: app.fetch,
};

export type AppType = typeof app;
