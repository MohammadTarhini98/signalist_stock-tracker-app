import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

/** Sends already signed-in users to the dashboard. Reads the session, so it sits behind Suspense. */
async function RedirectIfSignedIn() {
    const user = await getCurrentUser();
    if (user) redirect("/");
    return null;
}

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <main className="auth-layout">
            <Suspense fallback={null}>
                <RedirectIfSignedIn />
            </Suspense>

            <section className="auth-left-section scrollbar-hide-default">
                <Link href="/" className="auth-logo">
                    <Image src="/assets/icons/logo.svg" alt="Signalist logo" width={140} height={32} className="h-8 w-auto" />
                </Link>

                <div className="pb-6 lg:pb-8 flex-1">{children}</div>
            </section>

            <section className="auth-right-section">
                <div className="z-10 relative lg:mt-4 lg:mb-16">
                    {/* Product tagline. Swap in a real, attributed customer quote once you have one. */}
                    <p className="auth-blockquote">
                        Live prices, personalized alerts and AI-powered insights: your watchlist, working for you.
                    </p>
                    <p className="max-md:text-xs text-gray-500">
                        Track the market in real time and get a daily news summary tailored to your portfolio.
                    </p>
                </div>

                <div className="flex-1 relative">
                    <Image
                        src="/assets/images/dashboard.png"
                        alt="Signalist dashboard preview"
                        width={1440}
                        height={1150}
                        className="auth-dashboard-preview absolute top-0"
                    />
                </div>
            </section>
        </main>
    );
};

export default AuthLayout;
