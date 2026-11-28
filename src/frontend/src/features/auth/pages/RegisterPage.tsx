
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import AuthLayout from "../components/AuthLayout";
import FormField from "../../../components/FormField";
import FormInput from "../../../components/FormInput";
import { registerUser } from "../../../services/authService";
import { useAuth } from "../hooks/useAuth";

export default function RegisterPage() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const result = await registerUser(fullName, email, password);

            login(result);
            navigate("/");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            title="Create an account"
            description="Join Rezerv and start exploring hotels."
            footer={
                <>
                    Already have an account?{" "}
                    <Link
                        to="/login"
                        className="font-semibold text-orange-600 hover:text-orange-700"
                    >
                        Sign in
                    </Link>
                </>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                <FormField
                    label="Full name"
                    htmlFor="fullName"
                    labelClassName="mb-2 block text-sm font-medium text-slate-700"
                >
                    <FormInput
                        id="fullName"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="John Doe"
                        required
                        autoComplete="name"
                    />
                </FormField>

                <FormField
                    label="Email address"
                    htmlFor="email"
                    labelClassName="mb-2 block text-sm font-medium text-slate-700"
                >
                    <FormInput
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        autoComplete="email"
                    />
                </FormField>

                <FormField
                    label="Password"
                    htmlFor="password"
                    labelClassName="mb-2 block text-sm font-medium text-slate-700"
                >
                    <FormInput
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a password"
                        required
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                    />
                </FormField>

                <FormField
                    label="Confirm password"
                    htmlFor="confirmPassword"
                    labelClassName="mb-2 block text-sm font-medium text-slate-700"
                >
                    <FormInput
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm your password"
                        required
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                    />
                </FormField>

                {error && (
                    <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-orange-500 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Creating account..." : "Create account"}
                </button>
            </form>
        </AuthLayout>
    );
}
