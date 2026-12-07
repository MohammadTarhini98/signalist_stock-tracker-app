'use client'

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Navitems from "@/components/Navitems";
import { signOut } from "@/lib/actions/auth.actions";
import type { CurrentUser } from "@/lib/auth/session";

const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

const UserDropdown = ({ user }: { user: CurrentUser }) => {
    const router = useRouter();
    const [isSigningOut, startSignOut] = useTransition();

    const handleSignOut = () =>
        startSignOut(async () => {
            const result = await signOut();
            if (!result.success) {
                toast.error("Sign out failed", { description: result.error });
                return;
            }
            router.replace("/sign-in");
            router.refresh();
        });

    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-3 text-gray-400 hover:text-yellow-500">
                <Avatar className="h-8 w-8">
                    {user.image && <AvatarImage src={user.image} alt={user.name} />}
                    <AvatarFallback className="bg-yellow-500 text-yellow-900 text-sm font-bold">
                        {initialOf(user.name)}
                    </AvatarFallback>
                </Avatar>
                <div className="hidden md:flex flex-col items-start">
                    <span className="text-base font-medium">{user.name}</span>
                </div>
            </DropdownMenuTrigger>

            {/* w-auto overrides the shadcn default w-(--anchor-width), which clamped the popup to the trigger's width */}
            <DropdownMenuContent align="end" className="w-auto min-w-60 text-gray-400">
                {/* Base UI requires GroupLabel to be inside a Menu.Group */}
                <DropdownMenuGroup>
                    <DropdownMenuLabel>
                        <div className="flex relative items-center gap-3 py-2">
                            <Avatar className="h-10 w-10">
                                {user.image && <AvatarImage src={user.image} alt={user.name} />}
                                <AvatarFallback className="bg-yellow-500 text-yellow-900 text-sm font-bold">
                                    {initialOf(user.name)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                                <span className="text-base font-medium text-gray-400">{user.name}</span>
                                <span className="text-sm text-gray-500">{user.email}</span>
                            </div>
                        </div>
                    </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="bg-gray-600" />

                <DropdownMenuItem
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="text-md font-medium text-gray-100 focus:bg-transparent focus:text-yellow-500 transition-colors cursor-pointer"
                >
                    <LogOut className="h-4 w-4 mr-2 hidden sm:block" />
                    {isSigningOut ? "Logging out…" : "Logout"}
                </DropdownMenuItem>

                <nav className="px-1.5 py-1">
                    <Navitems vertical />
                </nav>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default UserDropdown;
