import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireFamilyMember } from "../middleware/family.js";
import { runRagPipeline } from "../infrastructure/rag/rag-engine.js";

const router = Router();

router.post(
  "/families/:familyId/notebooks/:notebookId/chat",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const familyId = req.params.familyId;
      const notebookId = req.params.notebookId;

      if (
        typeof familyId !== "string" ||
        familyId.length === 0 ||
        typeof notebookId !== "string" ||
        notebookId.length === 0
      ) {
        return res.status(400).json({
          error: "Family ID and notebook ID are required",
        });
      }

      const {
        question,
        conversationContext,
      } = req.body;

      if (
        typeof question !== "string" ||
        question.trim().length === 0
      ) {
        return res.status(400).json({
          error: "Question is required",
        });
      }

      if (
        conversationContext !== undefined &&
        !Array.isArray(conversationContext)
      ) {
        return res.status(400).json({
          error: "Conversation context must be an array",
        });
      }

      const normalizedConversationContext =
        Array.isArray(conversationContext)
          ? conversationContext.filter(
              (item): item is string =>
                typeof item === "string" &&
                item.trim().length > 0,
            )
          : [];
      const user = res.locals.user as {
        id: string;
      };
      const result = await runRagPipeline({
        question: question.trim(),
        familyId,
        notebookId,
        userId: user.id,
        conversationContext:
          normalizedConversationContext,
      });

      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);

export default router;