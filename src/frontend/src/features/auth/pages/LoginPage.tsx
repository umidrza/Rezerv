
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router";

import AuthLayout from "../components/AuthLayout";
import ErrorMessage from "../../../components/ErrorMessage";
import FormField from "../../../components/FormField";
import FormInput from "../../../components/FormInput";
import { loginUser } from "../../../services/authService";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const from = location.state?.from?.pathname || "/";

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const result = await loginUser(email, password);

            login(result);
            navigate(from, { replace: true });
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
            title="Welcome back"
            description="Sign in to continue using Rezerv."
            footer={
                <>
                    Don't have an account?{" "}
                    <Link
                        to="/register"
                        className="font-semibold text-orange-600 hover:text-orange-700"
                    >
                        Create account
                    </Link>
                </>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-5">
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

                <div className="text-right">
                    <Link
                        to="/forgot-password"
                        className="text-sm font-medium text-orange-600 hover:text-orange-700"
                    >
                        Forgot password?
                    </Link>
                </div>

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
                        placeholder="Enter your password"
                        required
                        autoComplete="current-password"
                    />
                </FormField>

                {error && <ErrorMessage message={error} />}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-orange-500 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>
        </AuthLayout>
    );
}
