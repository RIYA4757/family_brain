import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { prisma } from "../database/prisma.js";
import { env } from "../../config/env.js";

export const auth = betterAuth({
  baseURL: env.betterAuthUrl,
  secret: env.authSecret,

  trustedOrigins: [
    env.clientUrl,
    "http://localhost:3000",
  ],

  emailAndPassword: {
    enabled: true,
  },

  user: {
    modelName: "User",
    fields: {
      image: "imageUrl",
    },
  },

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
});