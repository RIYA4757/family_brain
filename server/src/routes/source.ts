import { Router } from "express";
import { SourceType, SourceVisibility} from "../generated/prisma/enums.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { requireFamilyMember } from "../middleware/family.js";
import { cloudinaryStorage } from "../infrastructure/storage/cloudinary.js";
// import { cloudinaryStorage } from "../infrastructure/storage/cloudinary.js";
import { ingestSource } from "../infrastructure/ingestion/source-ingestion.js";

const router = Router();

router.post(
  "/families/:familyId/notebooks/:notebookId/sources/upload-signature",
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

      const { sourceId, resourceType } = req.body;

      if (typeof sourceId !== "string" || sourceId.length === 0) {
        return res.status(400).json({
          error: "Source ID is required",
        });
      }

      const source = await prisma.source.findFirst({
        where: {
          id: sourceId,
          familyId,
          notebookId,
        },
      });

      if (!source) {
        return res.status(404).json({
          error: "Source not found",
        });
      }
      const user = res.locals.user as {
        id: string;
      };

      const membership = await prisma.familyMembership.findFirst({
        where: {
          familyId,
          userId: user.id,
          status: "ACTIVE",
        },
      });

      if (!membership) {
        return res.status(403).json({
          error: "You are not an active family member",
        });
      }

      
      const validResourceTypes = ["image", "raw", "video"] as const;

      if (
        typeof resourceType !== "string" ||
        !validResourceTypes.includes(
          resourceType as (typeof validResourceTypes)[number],
        )
      ) {
        return res.status(400).json({
          error: "Invalid resource type",
        });
      }

      const folder = `family-brain/${familyId}/${notebookId}`;

      const publicId = `${sourceId}`;

      const uploadSignature = cloudinaryStorage.createUploadSignature({
        publicId,
        folder,
        resourceType:
          resourceType as "image" | "raw" | "video",
      });

      return res.status(200).json({
        upload: uploadSignature,
      });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/families/:familyId/notebooks/:notebookId/sources",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const user = res.locals.user as {
        id: string;
      };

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

      const {
        title,
        type,
        visibility,
        originalName,
        mimeType,
        fileSize,
        sourceUrl,
      } = req.body;

      if (typeof title !== "string" || title.trim().length === 0) {
        return res.status(400).json({
          error: "Source title is required",
        });
      }

      const validTypes: SourceType[]  = [
        "PDF",
        "DOCX",
        "TEXT",
        "IMAGE",
        "VTT",
        "SRT",
        "WEBSITE",
        "YOUTUBE",
      ];

      if (typeof type !== "string" || !validTypes.includes(type as SourceType)) {
        return res.status(400).json({
          error: "Invalid source type",
        });
      }

      const validVisibility: SourceVisibility[] = [
        SourceVisibility.PRIVATE, SourceVisibility.SHARED];

      if (
        visibility !== undefined &&
        (typeof visibility !== "string" ||
          !validVisibility.includes(visibility as SourceVisibility))
      ) {
        return res.status(400).json({
          error: "Invalid source visibility",
        });
      }

      if (
        sourceUrl !== undefined &&
        sourceUrl !== null &&
        typeof sourceUrl !== "string"
      ) {
        return res.status(400).json({
          error: "Source URL must be a string",
        });
      }

      const source = await prisma.source.create({
        data: {
          familyId,
          notebookId,
          ownerId: user.id,
          title: title.trim(),
          type: type as SourceType,
          visibility: 
            typeof visibility === "string"
              ? visibility as SourceVisibility
              : SourceVisibility.PRIVATE,
          originalName:
            typeof originalName === "string"
              ? originalName
              : null,
          mimeType:
            typeof mimeType === "string"
              ? mimeType
              : null,
          fileSize:
            typeof fileSize === "number"
              ? BigInt(fileSize)
              : null,
          sourceUrl:
            typeof sourceUrl === "string"
              ? sourceUrl.trim() || null
              : null,
        },
      });

    return res.status(201).json({
        source: {
            ...source,
            fileSize: source.fileSize?.toString() ?? null,
        },
    });
    } catch (error) {
      next(error);
    }
  },
);
router.get(
  "/families/:familyId/notebooks/:notebookId/sources",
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

      const sources = await prisma.source.findMany({
        where: {
          familyId,
          notebookId,
        },
        orderBy: {
          updatedAt: "desc",
        },
      });

      return res.status(200).json({
        sources: sources.map((source) => ({
          ...source,
          fileSize: source.fileSize?.toString() ?? null,
        })),
      });
    } catch (error) {
      next(error);
    }
  },
);
router.get(
  "/families/:familyId/notebooks/:notebookId/sources/:sourceId",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const familyId = req.params.familyId;
      const notebookId = req.params.notebookId;
      const sourceId = req.params.sourceId;

      if (
        typeof familyId !== "string" ||
        familyId.length === 0 ||
        typeof notebookId !== "string" ||
        notebookId.length === 0 ||
        typeof sourceId !== "string" ||
        sourceId.length === 0
      ) {
        return res.status(400).json({
          error: "Family ID, notebook ID and source ID are required",
        });
      }

      const source = await prisma.source.findFirst({
        where: {
          id: sourceId,
          familyId,
          notebookId,
        },
      });

      if (!source) {
        return res.status(404).json({
          error: "Source not found",
        });
      }

      return res.status(200).json({
        source: {
          ...source,
          fileSize: source.fileSize?.toString() ?? null,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);
router.patch(
  "/families/:familyId/notebooks/:notebookId/sources/:sourceId",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const familyId = req.params.familyId;
      const notebookId = req.params.notebookId;
      const sourceId = req.params.sourceId;

      if (
        typeof familyId !== "string" ||
        familyId.length === 0 ||
        typeof notebookId !== "string" ||
        notebookId.length === 0 ||
        typeof sourceId !== "string" ||
        sourceId.length === 0
      ) {
        return res.status(400).json({
          error: "Family ID, notebook ID and source ID are required",
        });
      }

      const source = await prisma.source.findFirst({
        where: {
          id: sourceId,
          familyId,
          notebookId,
        },
      });

      if (!source) {
        return res.status(404).json({
          error: "Source not found",
        });
      }
      const user = res.locals.user as {
        id: string;
      };

      const membership = await prisma.familyMembership.findFirst({
        where: {
          familyId,
          userId: user.id,
          status: "ACTIVE",
        },
      });

      if (!membership) {
        return res.status(403).json({
          error: "You are not an active family member",
        });
      }

      if (membership.role !== "OWNER") {
        return res.status(403).json({
          error: "Only the family owner can change source visibility",
        });
      }

      const { title, visibility } = req.body;

      if (
        title === undefined &&
        visibility === undefined
      ) {
        return res.status(400).json({
          error: "At least one field is required",
        });
      }

      if (
        title !== undefined &&
        (typeof title !== "string" || title.trim().length === 0)
      ) {
        return res.status(400).json({
          error: "Source title must be a non-empty string",
        });
      }

      const validVisibility: SourceVisibility[] = [
        SourceVisibility.PRIVATE,
        SourceVisibility.SHARED,
      ];

      if (
        visibility !== undefined &&
        (typeof visibility !== "string" ||
          !validVisibility.includes(
            visibility as SourceVisibility,
          ))
      ) {
        return res.status(400).json({
          error: "Invalid source visibility",
        });
      }

      const updatedSource = await prisma.source.update({
        where: {
          id: sourceId,
        },
        data: {
          ...(title !== undefined
            ? { title: title.trim() }
            : {}),
          ...(visibility !== undefined
            ? {
                visibility:
                  visibility as SourceVisibility,
              }
            : {}),
        },
      });

      return res.status(200).json({
        source: {
          ...updatedSource,
          fileSize:
            updatedSource.fileSize?.toString() ?? null,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);
router.post(
  "/families/:familyId/notebooks/:notebookId/sources/:sourceId/upload-complete",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const familyId = req.params.familyId;
      const notebookId = req.params.notebookId;
      const sourceId = req.params.sourceId;

      if (
        typeof familyId !== "string" ||
        familyId.length === 0 ||
        typeof notebookId !== "string" ||
        notebookId.length === 0 ||
        typeof sourceId !== "string" ||
        sourceId.length === 0
      ) {
        return res.status(400).json({
          error: "Family ID, notebook ID and source ID are required",
        });
      }

      const source = await prisma.source.findFirst({
        where: {
          id: sourceId,
          familyId,
          notebookId,
        },
      });

      if (!source) {
        return res.status(404).json({
          error: "Source not found",
        });
      }

      const {
        publicId,
        secureUrl,
        resourceType,
        bytes,
      } = req.body;

      if (
        typeof publicId !== "string" ||
        publicId.trim().length === 0
      ) {
        return res.status(400).json({
          error: "Cloudinary public ID is required",
        });
      }
    const expectedPublicIdPrefix =
        `family-brain/${familyId}/${notebookId}/${sourceId}`;

    if (!publicId.trim().startsWith(expectedPublicIdPrefix)) {
        return res.status(400).json({
            error: "Cloudinary public ID does not belong to this source",
        });
     }

      if (
        typeof secureUrl !== "string" ||
        secureUrl.trim().length === 0
      ) {
        return res.status(400).json({
          error: "Cloudinary secure URL is required",
        });
      }

      if (
        typeof resourceType !== "string" ||
        resourceType.trim().length === 0
      ) {
        return res.status(400).json({
          error: "Cloudinary resource type is required",
        });
      }

      if (
        typeof bytes !== "number" ||
        !Number.isInteger(bytes) ||
        bytes < 0
      ) {
        return res.status(400).json({
          error: "File size must be a valid non-negative integer",
        });
      }

const updatedSource = await prisma.source.update({
  where: {
    id: sourceId,
  },
  data: {
    storageProvider: "cloudinary",
    storageKey: publicId.trim(),
    storageUrl: secureUrl.trim(),
    fileSize: BigInt(bytes),
    status: "PROCESSING",
  },
});

// Start document ingestion
const ingestionResult = await ingestSource(sourceId);

return res.status(200).json({
  source: {
    ...updatedSource,
    fileSize:
      updatedSource.fileSize?.toString() ?? null,
  },
  ingestion: {
    chunks: ingestionResult.chunks.length,
    pages: ingestionResult.pages,
  },
});
    } catch (error) {
      next(error);
    }
  },
);

export default router;