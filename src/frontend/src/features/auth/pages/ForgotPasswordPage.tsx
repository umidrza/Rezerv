import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";

import AuthLayout from "../components/AuthLayout";
import ErrorMessage from "../../../components/ErrorMessage";
import FormField from "../../../components/FormField";
import FormInput from "../../../components/FormInput";
import SuccessMessage from "../../../components/SuccessMessage";
import { forgotPassword } from "../../../services/authService";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setMessage("");
        setLoading(true);

        try {
            const result = await forgotPassword(email);
            setMessage(result.message);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to request a reset.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            title="Reset your password"
            description="Enter your email and we will send reset instructions if an account exists."
            footer={<Link to="/login" className="font-semibold text-orange-700">Back to sign in</Link>}
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                <FormField label="Email address" htmlFor="forgot-email">
                    <FormInput
                        id="forgot-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        autoComplete="email"
                    />
                </FormField>
                {error && <ErrorMessage message={error} />}
                {message && <SuccessMessage message={message} />}
                <button
                    type="submit"
                    disabled={loading}
                    className="h-12 w-full rounded-lg bg-orange-700 font-semibold text-white transition hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Sending..." : "Send reset link"}
                </button>
            </form>
        </AuthLayout>
    );
}
