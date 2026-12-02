import path from "node:path";
import express from "express";
import apiApp from "./artifacts/api-server/src/app";

const PORT = 3000;
const isProduction = process.env.NODE_ENV === "production";
const frontendRoot = path.resolve(import.meta.dirname, "artifacts/resp-planning-hub");

async function startServer() {
  const app = express();

  // Mount API routes (/api/*)
  app.use(apiApp);

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      configFile: path.resolve(frontendRoot, "vite.config.ts"),
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(frontendRoot, "dist/public");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[RESP Planning Hub] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
