import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

import AuthLayout from "../components/AuthLayout";
import ErrorMessage from "../../../components/ErrorMessage";
import SuccessMessage from "../../../components/SuccessMessage";
import {
    resendEmailVerification,
    verifyEmail,
} from "../../../services/authService";

export default function VerifyEmailPage() {
    const [params] = useSearchParams();
    const fragmentParams = new URLSearchParams(
        window.location.hash.startsWith("#")
            ? window.location.hash.slice(1)
            : window.location.hash,
    );
    const email = fragmentParams.get("email") ?? params.get("email") ?? "";
    const token = fragmentParams.get("token") ?? params.get("token");
    const [message, setMessage] = useState(
        params.get("sent") ? "Check your email for a verification link." : "",
    );
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!email || !token) return;

        let active = true;
        setLoading(true);
        verifyEmail(email, token)
            .then((result) => {
                if (active) setMessage(result.message);
            })
            .catch((err) => {
                if (active) setError(
                    err instanceof Error ? err.message : "Email verification failed.",
                );
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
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
            setError(err instanceof Error ? err.message : "Unable to resend verification.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            title="Verify your email"
            description="Confirm your address before signing in."
            footer={<Link to="/login" className="font-semibold text-orange-600">Continue to sign in</Link>}
        >
            {loading && <p className="text-slate-600">Processing verification...</p>}
            {error && <ErrorMessage message={error} />}
            {message && <SuccessMessage message={message} />}
            {!token && email && (
                <button
                    type="button"
                    onClick={resend}
                    disabled={loading}
                    className="mt-5 h-12 w-full rounded-lg border border-orange-200 bg-orange-50 font-semibold text-orange-800 transition hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    Resend verification email
                </button>
            )}
        </AuthLayout>
    );
}
