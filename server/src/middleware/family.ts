import type { NextFunction, Request, Response } from "express";
import { prisma } from "../infrastructure/database/prisma.js";

export async function requireFamilyMember(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const user = res.locals.user as {
      id: string;
    };

    const  familyId  = req.params.familyId;

    if (typeof familyId !== "string" || familyId.length === 0) {
      return res.status(400).json({
        error: "Family ID is required",
      });
    }

    const membership = await prisma.familyMembership.findUnique({
      where: {
        userId_familyId: {
          userId: user.id,
          familyId,
        },
      },
    });

    if (!membership || membership.status !== "ACTIVE") {
      return res.status(403).json({
        error: "You do not have access to this family",
      });
    }

    res.locals.familyMembership = membership;

    next();
  } catch (error) {
    next(error);
  }
}