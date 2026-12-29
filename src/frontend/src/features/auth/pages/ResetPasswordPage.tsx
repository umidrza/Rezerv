import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router";

import AuthPageShell from "../components/AuthPageShell";
import { routes } from "../../../shared/routing/routes";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import { resetPassword } from "../api/authService";
import { readAuthLinkFragment, removeSensitiveAuthLinkParameters } from "../utils/authLink";
import { Button } from "../../../shared/components/ui/button";

export default function ResetPasswordPage() {
    const [params] = useSearchParams();
    const location = useLocation();
    const fragmentParams = readAuthLinkFragment(location.hash);
    const emailParam = fragmentParams.get("email") ?? params.get("email") ?? "";
    const tokenParam = fragmentParams.get("token");
    const [email, setEmail] = useState(emailParam);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        removeSensitiveAuthLinkParameters();
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setMessage("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            const result = await resetPassword(
                email,
                tokenParam ?? "",
                password,
            );
            setMessage(result.message);
        } catch {
            setError("Unable to reset password. The link may be invalid or expired.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthPageShell
            variant="compact"
            title="Choose a new password"
            description="Enter and confirm a secure replacement password."
            footer={<Link to={routes.login} className="font-semibold text-brand-accent-text">Sign in</Link>}
        >
            <form onSubmit={handleSubmit} className="space-y-5">
                <FormField label="Email address" htmlFor="reset-email">
                    <FormInput
                        id="reset-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                    />
                </FormField>
                <FormField label="New password" htmlFor="reset-password">
                    <FormInput
                        id="reset-password"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                    />
                </FormField>
                <FormField label="Confirm password" htmlFor="reset-confirm-password">
                    <FormInput
                        id="reset-confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                    />
                </FormField>
                {error && <ErrorMessage message={error} />}
                {message && <SuccessMessage message={message} />}
                <Button
                    type="submit"
                    disabled={loading || !tokenParam}
                    size="lg"
                    className="h-12 w-full rounded-lg bg-brand-primary dark:text-brand-primary-foreground font-semibold text-white hover:bg-brand-primary-dark"
                >
                    {loading ? "Resetting..." : "Reset password"}
                </Button>
            </form>
        </AuthPageShell>
    );
}
