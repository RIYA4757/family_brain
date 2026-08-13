import { toNodeHandler } from "better-auth/node";
import { auth } from "../infrastructure/auth/auth.js";

export const authHandler = toNodeHandler(auth);