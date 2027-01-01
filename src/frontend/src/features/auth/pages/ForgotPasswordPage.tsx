import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";

import AuthPageShell from "../components/AuthPageShell";
import { routes } from "../../../shared/routing/routes";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import { forgotPassword } from "../api/authService";
import { Button } from "../../../shared/components/ui/button";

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
            setError(getErrorMessage(err, "Unable to request a reset."));
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthPageShell
            variant="compact"
            title="Reset your password"
            description="Enter your email and we will send reset instructions if an account exists."
            footer={<Link to={routes.login} className="font-semibold text-brand-accent-text">Back to sign in</Link>}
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
                <Button
                    type="submit"
                    disabled={loading}
                    size="lg"
                    className="h-12 w-full rounded-lg bg-brand-primary dark:text-brand-primary-foreground font-semibold text-white hover:bg-brand-primary-dark"
                >
                    {loading ? "Sending..." : "Send reset link"}
                </Button>
            </form>
        </AuthPageShell>
    );
}
