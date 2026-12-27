import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router";

import ErrorMessage from "../../../shared/components/ErrorMessage";
import {
  loginUser,
  sendTwoFactorCode,
  verifyTwoFactorCode,
  type TwoFactorChallenge,
} from "../api/authService";
import { useAuth } from "../hooks/useAuth";
import EmailField from "../../../shared/components/ui/EmailField";
import PasswordField from "../../../shared/components/ui/PasswordField";
import { routes } from "../../../shared/routing/routes";
import AuthPageShell from "../components/AuthPageShell";
import { Button } from "../../../shared/components/ui/button";
import { useTranslation } from "react-i18next";
import "../../../shared/i18n";

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [challenge, setChallenge] = useState<TwoFactorChallenge | null>(null);
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [codeSent, setCodeSent] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");

  const from = location.state?.from?.pathname || "/";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await loginUser(email, password, rememberMe);

      if ("challengeId" in result) {
        setChallenge(result);
        setChannel(result.availableChannels[0] ?? "email");
        setCodeSent(false);
        return;
      }

      login(result);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSendCode() {
    if (!challenge) return;
    setError("");
    setLoading(true);
    try {
      await sendTwoFactorCode(challenge.challengeId, channel);
      setCodeSent(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send a verification code. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challenge) return;
    setError("");
    setLoading(true);
    try {
      const authenticatedUser = await verifyTwoFactorCode(
        challenge.challengeId,
        verificationCode,
      );
      login(authenticatedUser);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The verification code could not be confirmed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageShell
      title="Welcome back"
      description={<>Sign in to manage your hotel reservations,<br className="hidden sm:block" /> saved stays, and member rates.</>}
      footer={<>New to Rezerv?{" "}<Link to={routes.register} className="font-semibold text-[#783200]">Create an account</Link></>}
      marketingBadge="Rezerv Member Benefits"
      marketingTitle={<>Unlock instant member savings<br />at 12,000+ curated hotels</>}
      marketingDescription={<>Enjoy complimentary room upgrades when available, flexible check-in,<br />and seamless trip management.</>}
    >
          {challenge ? (
            <section className="mt-6 space-y-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#18181b]">
                  {t("login.verifyTitle")}
                </h2>
                <p className="mt-1 text-[12px] leading-5 text-[#71717a]">
                  {t("login.verifyDescription")}
                </p>
              </div>
              <fieldset className="space-y-2">
                <legend className="mb-2 text-[12px] font-semibold text-[#3f3f46]">
                  {t("login.sendCodeTo")}
                </legend>
                {challenge.availableChannels.map((availableChannel) => (
                  <label
                    key={availableChannel}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#e4e4e7] px-3 py-2.5 text-[13px] text-[#3f3f46] focus-within:ring-2 focus-within:ring-[#c84b09]"
                  >
                    <input
                      type="radio"
                      name="verification-channel"
                      value={availableChannel}
                      checked={channel === availableChannel}
                      onChange={() => {
                        setChannel(availableChannel);
                        setCodeSent(false);
                      }}
                      className="accent-[#c84b09]"
                    />
                    {t(
                      availableChannel === "email"
                        ? "settings.email"
                        : "settings.sms",
                    )}
                  </label>
                ))}
              </fieldset>
              {codeSent ? (
                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <label
                    htmlFor="verification-code"
                    className="block text-[12px] font-semibold text-[#3f3f46]"
                  >
                    {t("login.code")}
                  </label>
                  <input
                    id="verification-code"
                    value={verificationCode}
                    onChange={(event) => setVerificationCode(event.target.value)}
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    maxLength={20}
                    required
                    className="h-11 w-full rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[14px] text-[#18181b] outline-none focus:border-[#c84b09] focus:ring-2 focus:ring-[#c84b09]/20"
                  />
                  {error && <ErrorMessage message={error} />}
                  <Button
                    type="submit"
                    disabled={loading || !verificationCode.trim()}
                    size="lg"
                    className="h-11 w-full rounded-[10px] bg-[#c84b09] text-[14px] font-semibold text-white hover:bg-[#9f3b07]"
                  >
                    {loading ? t("login.verifying") : t("login.verifyAndSignIn")}
                  </Button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleSendCode()}
                    className="w-full text-[12px] font-semibold text-[#783200] hover:underline disabled:opacity-50"
                  >
                    {t("login.sendNewCode")}
                  </button>
                </form>
              ) : (
                <>
                  {error && <ErrorMessage message={error} />}
                  <Button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleSendCode()}
                    size="lg"
                    className="h-11 w-full rounded-[10px] bg-[#c84b09] text-[14px] font-semibold text-white hover:bg-[#9f3b07]"
                  >
                    {loading ? t("login.sending") : t("login.sendCode")}
                  </Button>
                </>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setChallenge(null);
                  setVerificationCode("");
                  setError("");
                }}
                className="w-full text-[12px] font-semibold text-[#71717a] hover:text-[#18181b]"
              >
                {t("login.backToSignIn")}
              </button>
            </section>
          ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <EmailField
              id="email"
              value={email}
              onChange={setEmail}
              placeholder="elena.rostova@example.com"
            />

            <PasswordField
              id="password"
              value={password}
              onChange={setPassword}
              placeholder="Enter your password"
              autoComplete="current-password"
              label="Password"
            />

            <div className="flex h-[18px] items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium tracking-[0.1px] text-[#52525b]">
                <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="sr-only" />
                <span className={`flex size-[18px] items-center justify-center rounded-[5px] border ${rememberMe ? "border-[#c84b09] bg-[#c84b09] text-white" : "border-[#e4e4e7] bg-white"}`}>
                  {rememberMe && <span className="block h-2 w-1 rotate-45 border-b-2 border-r-2" />}
                </span>
                Remember me
              </label>
              <Link to={routes.forgotPassword} className="text-[13px] font-medium tracking-[0.1px] text-[#783200]">Forgot password?</Link>
            </div>

            {error && <ErrorMessage message={error} />}

            <Button
              type="submit"
              disabled={loading}
              aria-label={loading ? "Signing in..." : "Sign in"}
              size="lg"
              className="h-11 w-full rounded-[10px] bg-[#c84b09] text-[14px] font-semibold text-white hover:bg-[#9f3b07]"
            >
              {loading ? "Signing in..." : "Login"}
            </Button>

          </form>
          )}
    </AuthPageShell>
  );
}
