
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
