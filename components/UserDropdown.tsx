
'use client'

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {LogOut} from "lucide-react";
import Navitems from "@/components/Navitems";
const UserDropdown = () => {
    const router = useRouter();

    const handleSignOut = async () => {
        router.push("/sign-in");
    };

    const user = {
        name: "Mohammad",
        email: "mohamadtarhini@outlook.com"
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className="flex items-center gap-3 text-gray-400 hover:text-yellow-500"
            >
                <Avatar className="h-8 w-8">
                    <AvatarImage
                        src="https://github.com/MohammadTarhini98.png"
                        alt="Mohammad Tarhini"
                    />
                    <AvatarFallback>
                        {user.name[0]}
                    </AvatarFallback>
                </Avatar>

                <div className="hidden md:flex flex-col items-start">
        <span className="text-base font-medium">
            {user.name}
        </span>
                </div>
            </DropdownMenuTrigger>

            {/* w-auto overrides the shadcn default w-(--anchor-width), which clamped the popup to the trigger's width */}
            <DropdownMenuContent align="end" className="w-auto min-w-60 text-gray-400">

                {/* Base UI requires GroupLabel to be inside a Menu.Group */}
                <DropdownMenuGroup>
                <DropdownMenuLabel>
                    <div className="flex relative items-center gap-3 py-2">
                        <Avatar className="h-10 w-10">
                            <AvatarImage
                                src="https://github.com/MohammadTarhini98.png"
                                alt="Mohammad Tarhini"
                            />
                            <AvatarFallback className="bg-yellow-500 text-yellow-900 text-sm font-bold">
                                {user.name[0]}
                            </AvatarFallback>
                        </Avatar>

                        <div className="flex flex-col">
                            <span className = "text-base font-medium text-gray-400">


                                {user.name}

                            </span>
                            <span className="text-sm text-gray-500">
                           {user.email}


                       </span>

                        </div>

                    </div>

                </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="bg-gray-600"/>

                <DropdownMenuItem onClick={handleSignOut}
                                  className="text-sm text-gray-100 text-md font-medium focus:bg-transparent
                                  focus:text-yellow-500 transition-colors cursor-pointer">
                    <LogOut className="h-4 w-4 mr-2 hidden sm:block"/>

                    Logout

                </DropdownMenuItem>

                <nav className="px-1.5 py-1">

                    <Navitems vertical/>

                </nav>




            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default UserDropdown;
