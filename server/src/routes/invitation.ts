import { Router } from "express";
import crypto from "node:crypto";
import { prisma } from "../infrastructure/database/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { requireFamilyMember } from "../middleware/family.js";

const router = Router();

const INVITATION_EXPIRY_DAYS = 7;

function hashToken(token: string) {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

/**
 * Create a family invitation.
 *
 * Only OWNER and ADMIN members can invite.
 */
router.post(
  "/families/:familyId/invitations",
  requireAuth,
  requireFamilyMember,
  async (req, res, next) => {
    try {
      const familyId = req.params.familyId;

      if (typeof familyId !== "string" || !familyId) {
        return res.status(400).json({
          error: "Family ID is required",
        });
      }

      const membership = res.locals.familyMembership as {
        role: "OWNER" | "ADMIN" | "MEMBER" | "CHILD";
        status: "ACTIVE" | "INVITED" | "REMOVED";
      };

      if (
        membership.role !== "OWNER" &&
        membership.role !== "ADMIN"
      ) {
        return res.status(403).json({
          error: "Only family owners and admins can invite members",
        });
      }

      const { email, role } = req.body;

      if (
        typeof email !== "string" ||
        email.trim().length === 0
      ) {
        return res.status(400).json({
          error: "Email is required",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const allowedRoles = ["MEMBER", "CHILD"] as const;

      if (
        typeof role !== "string" ||
        !allowedRoles.includes(
          role as (typeof allowedRoles)[number],
        )
      ) {
        return res.status(400).json({
          error: "Invalid invitation role",
        });
      }

      const existingUser = await prisma.user.findUnique({
        where: {
          email: normalizedEmail,
        },
        include: {
          memberships: {
            where: {
              familyId,
            },
          },
        },
      });

      if (
        existingUser?.memberships.some(
          (membership) => membership.status === "ACTIVE",
        )
      ) {
        return res.status(409).json({
          error: "This user is already a member of the family",
        });
      }

      const existingInvitation =
        await prisma.familyInvitation.findFirst({
          where: {
            familyId,
            email: normalizedEmail,
            status: "PENDING",
            expiresAt: {
              gt: new Date(),
            },
          },
        });

      if (existingInvitation) {
        return res.status(409).json({
          error: "A pending invitation already exists for this email",
        });
      }

      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = hashToken(rawToken);

      const expiresAt = new Date(
        Date.now() +
          INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
      );

      const invitation = await prisma.familyInvitation.create({
        data: {
          familyId,
          email: normalizedEmail,
          role: role as "MEMBER" | "CHILD",
          tokenHash,
          expiresAt,
          status: "PENDING",
          createdById: (
            res.locals.user as { id: string }
          ).id,
        },
      });

      return res.status(201).json({
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
        },

        // Development only.
        // Later this becomes the email invitation URL.
        invitationToken: rawToken,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * Get invitation details.
 *
 * This endpoint does not require authentication because
 * a new user must be able to open an invitation first.
 */
router.get(
  "/invitations/:token",
  async (req, res, next) => {
    try {
      const token = req.params.token;

      if (typeof token !== "string" || !token) {
        return res.status(400).json({
          error: "Invitation token is required",
        });
      }

      const tokenHash = hashToken(token);

      const invitation =
        await prisma.familyInvitation.findUnique({
          where: {
            tokenHash,
          },
          include: {
            family: true,
          },
        });

      if (!invitation) {
        return res.status(404).json({
          error: "Invitation not found",
        });
      }

      if (
        invitation.status !== "PENDING" ||
        invitation.expiresAt <= new Date()
      ) {
        return res.status(410).json({
          error: "Invitation is expired or no longer valid",
        });
      }

      return res.status(200).json({
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          family: {
            id: invitation.family.id,
            name: invitation.family.name,
          },
          expiresAt: invitation.expiresAt,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * Accept an invitation.
 *
 * The user must already be authenticated.
 */
router.post(
  "/invitations/:token/accept",
  requireAuth,
  async (req, res, next) => {
    try {
      const token = req.params.token;

      if (typeof token !== "string" || !token) {
        return res.status(400).json({
          error: "Invitation token is required",
        });
      }

      const tokenHash = hashToken(token);

      const user = res.locals.user as {
        id: string;
        email: string;
      };

      const invitation =
        await prisma.familyInvitation.findUnique({
          where: {
            tokenHash,
          },
        });

      if (!invitation) {
        return res.status(404).json({
          error: "Invitation not found",
        });
      }

      if (
        invitation.status !== "PENDING" ||
        invitation.expiresAt <= new Date()
      ) {
        return res.status(410).json({
          error: "Invitation is expired or no longer valid",
        });
      }

      if (
        user.email.toLowerCase() !==
        invitation.email.toLowerCase()
      ) {
        return res.status(403).json({
          error:
            "This invitation was issued for a different email address",
        });
      }

      const membership = await prisma.$transaction(
        async (tx) => {
          const existingMembership =
            await tx.familyMembership.findUnique({
              where: {
                userId_familyId: {
                  userId: user.id,
                  familyId: invitation.familyId,
                },
              },
            });

          let membership;

          if (existingMembership) {
            membership =
              await tx.familyMembership.update({
                where: {
                  id: existingMembership.id,
                },
                data: {
                  role: invitation.role,
                  status: "ACTIVE",
                },
              });
          } else {
            membership =
              await tx.familyMembership.create({
                data: {
                  userId: user.id,
                  familyId: invitation.familyId,
                  role: invitation.role,
                  status: "ACTIVE",
                },
              });
          }

          await tx.familyInvitation.update({
            where: {
              id: invitation.id,
            },
            data: {
              status: "ACCEPTED",
              acceptedAt: new Date(),
            },
          });

          return membership;
        },
      );

      return res.status(200).json({
        message: "Invitation accepted successfully",
        membership,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;