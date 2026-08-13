import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { prisma } from "../database/prisma.js";
import { env } from "../../config/env.js";

export const auth = betterAuth({
  baseURL: env.betterAuthUrl,
  secret: env.authSecret,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
});