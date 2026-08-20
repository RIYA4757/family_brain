import { Router } from "express";
import { prisma } from "../infrastructure/database/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { requireFamilyMember } from "../middleware/family.js";

const router = Router();

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const user = res.locals.user as {
      id: string;
    };

    const { name } = req.body;

    if (typeof name !== "string" || name.trim().length === 0) {
      return res.status(400).json({
        error: "Family name is required",
      });
    }

    const family = await prisma.$transaction(async (tx) => {
      const createdFamily = await tx.family.create({
        data: {
          name: name.trim(),
        },
      });

      await tx.familyMembership.create({
        data: {
          familyId: createdFamily.id,
          userId: user.id,
          role: "OWNER",
          status: "ACTIVE",
        },
      });

      return createdFamily;
    });

    return res.status(201).json({
      family,
    });
  } catch (error) {
    next(error);
  }
});
router.get(
  "/",
  requireAuth,
  async (_req, res, next) => {
    try {
      const user = res.locals.user as {
        id: string;
      };

      const memberships =
        await prisma.familyMembership.findMany({
          where: {
            userId: user.id,
            status: "ACTIVE",
          },
          include: {
            family: true,
          },
          orderBy: {
            createdAt: "asc",
          },
        });

      return res.status(200).json({
        families: memberships.map(
          (membership) => membership.family,
        ),
      });
    } catch (error) {
      next(error);
    }
  },
);
router.get(
  "/:familyId/members",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const familyId = req.params.familyId;

      if (
        typeof familyId !== "string" ||
        familyId.length === 0
      ) {
        return res.status(400).json({
          error: "Family ID is required",
        });
      }

      const members =
        await prisma.familyMembership.findMany({
          where: {
            familyId,
            status: {
              in: ["ACTIVE", "INVITED"],
            },
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        });

      return res.status(200).json({
        members: members.map((membership) => ({
          id: membership.id,
          userId: membership.userId,
          name: membership.user.name,
          email: membership.user.email,
          role: membership.role,
          status: membership.status,
          createdAt: membership.createdAt,
        })),
      });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/:familyId",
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

    const family = await prisma.family.findUnique({
      where: {
        id: familyId,
    },
  });

      if (!family) {
        return res.status(404).json({
          error: "Family not found",
        });
      }

      return res.status(200).json({
        family,
        membership: res.locals.familyMembership,
      });
    } catch (error) {
      next(error);
    }
  },
);



export default router;