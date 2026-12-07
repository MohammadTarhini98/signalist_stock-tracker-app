import type { Metadata } from "next";
import SignUpForm from "@/components/forms/SignUpForm";

export const metadata: Metadata = { title: "Sign up · Signalist" };

const SignUpPage = () => <SignUpForm />;

export default SignUpPage;
