import app from "./app.js";
import { env } from "./config/env.js";

const PORT = parseInt(env.PORT, 10) || 5000;

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`===============================================`);
  console.log(` IMS Backend Server running on port ${PORT}`);
  console.log(` Environment: ${env.NODE_ENV}`);
  console.log(` Health check: http://0.0.0.0:${PORT}/api/v1/health`);
  console.log(`===============================================`);
});

// Graceful shutdown handling
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  server.close(() => {
    console.log("Server closed.");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("SIGINT received. Shutting down gracefully...");
  server.close(() => {
    console.log("Server closed.");
    process.exit(0);
  });
});

