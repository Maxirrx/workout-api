
import "reflect-metadata";
import express from "express";
import swaggerUi from "swagger-ui-express";
import openapi from "./Infra/Config/openapi";
import { pool } from "./Infra/Config/db";
import appRouter from "./Infra/Http/Route/app/app";
import wmRouter from "./Infra/Http/Route/wm/wm";
import authRouter from "./Infra/Http/Route/AuthRoute";
import { errorHandler } from "./Utils/errorHandler";

const app = express();
const PORT = 3000;

app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  const { method, path } = req;

  res.once("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const status = res.statusCode;
    const statusColor = status >= 500 ? 91 : status >= 400 ? 93 : status >= 300 ? 96 : 92;

    const methodLabel = `\x1b[1;7;96m ${method.padEnd(7)} \x1b[0m`;
    const statusLabel = `\x1b[1;7;${statusColor}m ${status} \x1b[0m`;
    const durationLabel = `\x1b[1m${durationMs.toFixed(1)} ms\x1b[0m`;

    console.log(`${methodLabel} ${statusLabel}  ${path}  │  ${durationLabel}`);
  });

  next();
});

app.use(express.json());
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.use("/auth", authRouter);
app.use("/wm", wmRouter);
app.use("/app", appRouter);
app.use(errorHandler);

async function main(): Promise<void> {
  try {
    await pool.query("SELECT 1");
    console.log("PostgreSQL connecté");

    app.listen(PORT, () => {
      console.log(`API : http://localhost:${PORT}`);
      console.log(`Swagger : http://localhost:${PORT}/api-docs`);
    });

  } catch (error) {
    console.error("Erreur de connexion PostgreSQL :", error);
    process.exit(1);
  }
}

void main();

export default app;
