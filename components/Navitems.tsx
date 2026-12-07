'use client'

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/constants";
import SearchCommand, { openStockSearch } from "@/components/SearchCommand";

type NavitemsProps = {
    /** Always stack links vertically (e.g. inside a dropdown), instead of going horizontal on sm+ */
    vertical?: boolean;
};

const SEARCH_HREF = "/search";

const isActive = (pathname: string | null, href: string) => {
    if (!pathname) return false;
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
};

/** Renders the links. `pathname` is null while the URL isn't known yet (static shell). */
const NavList = ({ vertical = false, pathname }: NavitemsProps & { pathname: string | null }) => (
    <ul className={`flex font-medium ${vertical ? "flex-col gap-3" : "flex-col sm:flex-row gap-3 sm:gap-10"}`}>
        {NAV_ITEMS.map(({ href, label }) => {
            // "Search" opens the search dialog instead of navigating.
            if (href === SEARCH_HREF) {
                return (
                    <li key={href}>
                        {vertical ? (
                            // The dropdown can't host the dialog (it unmounts on close), so ask the header's instance to open.
                            <button type="button" onClick={openStockSearch} className="search-text">
                                {label}
                            </button>
                        ) : (
                            <SearchCommand renderAs="text" label={label} />
                        )}
                    </li>
                );
            }

            return (
                <li key={href}>
                    <Link
                        href={href}
                        className={`hover:text-yellow-500 transition-colors ${isActive(pathname, href) ? "text-gray-100" : ""}`}
                    >
                        {label}
                    </Link>
                </li>
            );
        })}
    </ul>
);

const NavListWithPathname = (props: NavitemsProps) => {
    const pathname = usePathname();
    return <NavList {...props} pathname={pathname} />;
};

/**
 * usePathname() is request-time data on dynamic routes (e.g. /stocks/[symbol]),
 * so with cacheComponents it must sit behind Suspense. The fallback renders the
 * same links without the active highlight, so nothing shifts while it resolves.
 */
const Navitems = (props: NavitemsProps) => (
    <Suspense fallback={<NavList {...props} pathname={null} />}>
        <NavListWithPathname {...props} />
    </Suspense>
);

export default Navitems;
