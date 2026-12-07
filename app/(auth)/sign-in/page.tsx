import type { Metadata } from "next";
import SignInForm from "@/components/forms/SignInForm";

export const metadata: Metadata = { title: "Sign in · Signalist" };

const SignInPage = () => <SignInForm />;

export default SignInPage;
