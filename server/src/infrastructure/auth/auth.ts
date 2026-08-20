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
 advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },

  user: {
    modelName: "User",

    fields: {
      image: "imageUrl",
    },

   additionalFields: {
  firstName: {
    type: "string",
    required: true,
  },

  lastName: {
    type: "string",
    required: true,
  },

  phoneNumber: {
    type: "string",
    required: false,
  },

  dateOfBirth: {
    type: "date",
    required: false,
  },

  accountType: {
    type: "string",
    required: true,
    defaultValue: "ADULT",
  },
 },
},

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
});