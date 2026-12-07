import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import Navitems from "@/components/Navitems";
import UserDropdown from "@/components/UserDropdown";
import { requireUser } from "@/lib/auth/session";

/**
 * Reads the session, so it streams in behind Suspense (required with cacheComponents).
 * Also the real auth gate for (root) pages: Proxy only checks that a cookie exists,
 * this verifies it and redirects to /sign-in if the session is invalid or expired.
 */
async function UserMenu() {
    const user = await requireUser();
    return <UserDropdown user={user} />;
}

const UserMenuSkeleton = () => (
    <div className="flex items-center gap-3" aria-hidden="true">
        <div className="h-8 w-8 rounded-full bg-gray-600 animate-pulse" />
        <div className="hidden md:block h-4 w-24 rounded bg-gray-600 animate-pulse" />
    </div>
);

const Header = () => {
    return (
        <header className="sticky top-0 header">
            <div className="container header-wrapper">
                <Link href="/">
                    <Image
                        src="/assets/icons/logo.svg"
                        alt="Signalist logo"
                        width={140}
                        height={32}
                        className="h-8 w-auto cursor-pointer"
                    />
                </Link>
                <nav className="hidden sm:block">
                    <Navitems />
                </nav>

                <Suspense fallback={<UserMenuSkeleton />}>
                    <UserMenu />
                </Suspense>
            </div>
        </header>
    );
};

export default Header;
