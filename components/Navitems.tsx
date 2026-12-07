
'use client'

import { NAV_ITEMS } from "@/lib/constants";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavitemsProps = {
    /** Always stack links vertically (e.g. inside a dropdown), instead of going horizontal on sm+ */
    vertical?: boolean;
};

const Navitems = ({ vertical = false }: NavitemsProps) => {
    const pathname = usePathname();

    const isActive = (path: string) => {
        if (path === '/') return pathname === '/';

        return pathname.startsWith(path);
    };

    return (
        <ul className={`flex font-medium ${
            vertical ? 'flex-col gap-3' : 'flex-col sm:flex-row gap-3 sm:gap-10'
        }`}>

            {NAV_ITEMS.map(({ href, label }) => (
                <li key={href}>
                    <Link
                        href={href}
                        className={`hover:text-yellow-500 transition-colors ${
                            isActive(href) ? 'text-gray-100' : ''
                        }`}
                    >
                        {label}
                    </Link>
                </li>
            ))}

        </ul>
    );
};

export default Navitems;
