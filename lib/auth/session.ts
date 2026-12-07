import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";

/**
 * Data Access Layer for the signed-in user.
 *
 * With cacheComponents enabled, these read request headers, so every caller
 * must render inside a <Suspense> boundary. React's cache() de-duplicates the
 * session lookup within one request.
 */

/** The fields of the user that UI components are allowed to see. */
export type CurrentUser = {
    id: string;
    name: string;
    email: string;
    image: string | null;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return null;

    const { id, name, email, image } = session.user;
    return { id, name, email, image: image ?? null };
});

/** Returns the signed-in user, or redirects to /sign-in. */
export const requireUser = async (): Promise<CurrentUser> => {
    const user = await getCurrentUser();
    if (!user) redirect("/sign-in");
    return user;
};
