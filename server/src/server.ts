import "dotenv/config";
import { authHandler } from "./routes/auth.js";
import cors from "cors";
import express from "express";
import helmet from "helmet";

import { env } from "./config/env.js";
import apiRouter from "./routes/index.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);

app.all("/api/auth/*splat", authHandler);
app.use(express.json());
app.use("/api", apiRouter);
app.listen(env.port, () => {
  console.log(
    `Family Brain server running on http://localhost:${env.port}`,
  );
});