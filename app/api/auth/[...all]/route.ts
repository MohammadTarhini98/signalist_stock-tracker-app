import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth/auth";

// Better Auth's HTTP endpoints (/api/auth/*): sign-up, sign-in, sign-out, session.
export const { GET, POST } = toNextJsHandler(auth);
