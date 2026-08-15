import { Router } from "express";
import { prisma } from "../infrastructure/database/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { requireFamilyMember } from "../middleware/family.js";

const router = Router();

router.post(
  "/families/:familyId/notebooks",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const user = res.locals.user as {
        id: string;
      };

      const familyId = req.params.familyId;

      if (typeof familyId !== "string" || familyId.length === 0) {
        return res.status(400).json({
          error: "Family ID is required",
        });
      }

      const { title, description } = req.body;

      if (typeof title !== "string" || title.trim().length === 0) {
        return res.status(400).json({
          error: "Notebook title is required",
        });
      }

      if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
      ) {
        return res.status(400).json({
          error: "Notebook description must be a string",
        });
      }

      const notebook = await prisma.notebook.create({
        data: {
          familyId,
          ownerId: user.id,
          title: title.trim(),
          description:
            typeof description === "string"
              ? description.trim() || null
              : null,
        },
      });

      return res.status(201).json({
        notebook,
      });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/families/:familyId/notebooks",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const familyId = req.params.familyId;

      if (typeof familyId !== "string" || familyId.length === 0) {
        return res.status(400).json({
          error: "Family ID is required",
        });
      }

      const notebooks = await prisma.notebook.findMany({
        where: {
          familyId,
        },
        orderBy: {
          updatedAt: "desc",
        },
      });

      return res.status(200).json({
        notebooks,
      });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/families/:familyId/notebooks/:notebookId",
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

      const notebook = await prisma.notebook.findFirst({
        where: {
          id: notebookId,
          familyId,
        },
      });

      if (!notebook) {
        return res.status(404).json({
          error: "Notebook not found",
        });
      }

      return res.status(200).json({
        notebook,
      });
    } catch (error) {
      next(error);
    }
  },
);
router.patch(
  "/families/:familyId/notebooks/:notebookId",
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

      const { title, description } = req.body;

      if (
        title !== undefined &&
        (typeof title !== "string" || title.trim().length === 0)
      ) {
        return res.status(400).json({
          error: "Notebook title must be a non-empty string",
        });
      }

      if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
      ) {
        return res.status(400).json({
          error: "Notebook description must be a string",
        });
      }

      if (title === undefined && description === undefined) {
        return res.status(400).json({
          error: "At least one field is required",
        });
      }

      const existingNotebook = await prisma.notebook.findFirst({
        where: {
          id: notebookId,
          familyId,
        },
      });

      if (!existingNotebook) {
        return res.status(404).json({
          error: "Notebook not found",
        });
      }

      const notebook = await prisma.notebook.update({
        where: {
          id: notebookId,
        },
        data: {
          ...(title !== undefined
            ? { title: title.trim() }
            : {}),
          ...(description !== undefined
            ? {
                description:
                  typeof description === "string"
                    ? description.trim() || null
                    : null,
              }
            : {}),
        },
      });

      return res.status(200).json({
        notebook,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;