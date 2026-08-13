import { Router } from "express";
import databaseRouter from "./database.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "family-brain-server",
  });
});

router.use("/database", databaseRouter);

export default router;