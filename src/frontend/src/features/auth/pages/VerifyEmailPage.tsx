import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";

import AuthPageShell from "../components/AuthPageShell";
import { routes } from "../../../shared/routing/routes";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import {
    resendEmailVerification,
    verifyEmail,
} from "../api/authService";
import { readAuthLinkFragment, removeSensitiveAuthLinkParameters } from "../utils/authLink";
import { Button } from "../../../shared/components/ui/button";

export default function VerifyEmailPage() {
    const [params] = useSearchParams();
    const location = useLocation();
    const fragmentParams = readAuthLinkFragment(location.hash);
    const email = fragmentParams.get("email") ?? params.get("email") ?? "";
    const token = fragmentParams.get("token");
    const [message, setMessage] = useState(
        params.get("sent") ? "Check your email for a verification link." : "",
    );
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        removeSensitiveAuthLinkParameters();
    }, []);

    useEffect(() => {
        if (!email || !token) return;

        let active = true;
        const frame = window.requestAnimationFrame(() => {
            setLoading(true);
            verifyEmail(email, token)
                .then((result) => {
                    if (active) setMessage(result.message);
                })
                .catch(() => {
                    if (active) setError("Email verification failed. The link may be invalid or expired.");
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        });

        return () => {
            active = false;
            window.cancelAnimationFrame(frame);
        };
    }, [email, token]);

    async function resend() {
        if (!email) return;
        setError("");
        setLoading(true);
        try {
            const result = await resendEmailVerification(email);
            setMessage(result.message);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to resend verification."));
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthPageShell
            variant="compact"
            title="Verify your email"
            description="Confirm your address before signing in."
            footer={<Link to={routes.login} className="font-semibold text-brand-accent-text">Continue to sign in</Link>}
        >
            {loading && <p className="text-muted-foreground">Processing verification...</p>}
            {error && <ErrorMessage message={error} />}
            {message && <SuccessMessage message={message} />}
            {!token && email && (
                <Button
                    type="button"
                    onClick={resend}
                    disabled={loading}
                    size="lg"
                    variant="outline"
                    className="mt-5 h-12 w-full rounded-lg border-brand-primary/30 bg-brand-subtle font-semibold text-brand-accent-text hover:bg-brand-subtle"
                >
                    Resend verification email
                </Button>
            )}
        </AuthPageShell>
    );
}
