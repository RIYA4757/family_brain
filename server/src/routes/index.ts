import { Router } from "express";
import databaseRouter from "./database.js";
import familyRouter from "./family.js";
import { requireAuth } from "../middleware/auth.js";
import notebookRouter from "./notebook.js";
import sourceRouter from "./source.js";
import chatRouter from "./chat.js";
import invitationRouter from "./invitation.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "family-brain-server",
  });
});

router.get("/me", requireAuth, (_req, res) => {
  res.status(200).json({
    user: res.locals.user,
  });
});

router.use("/database", databaseRouter);
router.use("/families", familyRouter);
router.use(notebookRouter);
router.use(sourceRouter);
router.use(chatRouter);
router.use(invitationRouter);

export default router;