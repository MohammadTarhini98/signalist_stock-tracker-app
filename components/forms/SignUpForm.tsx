'use client'

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import InputField from "@/components/forms/InputField";
import SelectField from "@/components/forms/SelectField";
import FooterLink from "@/components/forms/FooterLink";
import { signUpWithEmail } from "@/lib/actions/auth.actions";
import { signUpSchema, type SignUpInput } from "@/lib/validation/auth";
import { COUNTRY_OPTIONS } from "@/lib/countries";
import { INVESTMENT_GOALS, PREFERRED_INDUSTRIES, RISK_TOLERANCE_OPTIONS } from "@/lib/constants";

const SignUpForm = () => {
    const router = useRouter();
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<SignUpInput>({
        resolver: zodResolver(signUpSchema),
        defaultValues: {
            fullName: "",
            email: "",
            password: "",
            country: "",
            investmentGoals: "Growth",
            riskTolerance: "Medium",
            preferredIndustry: "Technology",
        },
        mode: "onBlur",
    });

    const onSubmit = async (data: SignUpInput) => {
        const result = await signUpWithEmail(data);
        if (!result.success) {
            toast.error("Sign up failed", { description: result.error });
            return;
        }
        toast.success("Account created");
        router.replace("/");
        router.refresh();
    };

    return (
        <>
            <h1 className="form-title">Sign up &amp; personalize</h1>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                <InputField
                    name="fullName"
                    label="Full name"
                    placeholder="Jane Doe"
                    autoComplete="name"
                    registration={register("fullName")}
                    error={errors.fullName}
                />
                <InputField
                    name="email"
                    label="Email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    registration={register("email")}
                    error={errors.email}
                />
                <InputField
                    name="password"
                    label="Password"
                    type="password"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    registration={register("password")}
                    error={errors.password}
                />

                <SelectField
                    name="country"
                    label="Country"
                    placeholder="Select your country"
                    options={COUNTRY_OPTIONS}
                    control={control}
                />
                <SelectField
                    name="investmentGoals"
                    label="Investment goals"
                    placeholder="Select your investment goal"
                    options={INVESTMENT_GOALS}
                    control={control}
                />
                <SelectField
                    name="riskTolerance"
                    label="Risk tolerance"
                    placeholder="Select your risk level"
                    options={RISK_TOLERANCE_OPTIONS}
                    control={control}
                />
                <SelectField
                    name="preferredIndustry"
                    label="Preferred industry"
                    placeholder="Select your preferred industry"
                    options={PREFERRED_INDUSTRIES}
                    control={control}
                />

                <Button type="submit" disabled={isSubmitting} className="yellow-btn w-full mt-5">
                    {isSubmitting ? "Creating account…" : "Start your investing journey"}
                </Button>

                <FooterLink text="Already have an account?" linkText="Sign in" href="/sign-in" />
            </form>
        </>
    );
};

export default SignUpForm;
