import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router";

import ErrorMessage from "../../../shared/components/ErrorMessage";
import { loginUser } from "../api/authService";
import { useAuth } from "../hooks/useAuth";
import EmailField from "../../../shared/components/ui/EmailField";
import PasswordField from "../../../shared/components/ui/PasswordField";
import { routes } from "../../../shared/routing/routes";
import AuthPageShell from "../components/AuthPageShell";
import { Button } from "../../../shared/components/ui/button";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const from = location.state?.from?.pathname || "/";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await loginUser(email, password, rememberMe);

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

  return (
    <AuthPageShell
      title="Welcome back"
      description={<>Sign in to manage your hotel reservations,<br className="hidden sm:block" /> saved stays, and member rates.</>}
      footer={<>New to Rezerv?{" "}<Link to={routes.register} className="font-semibold text-[#783200]">Create an account</Link></>}
      marketingBadge="Rezerv Member Benefits"
      marketingTitle={<>Unlock instant member savings<br />at 12,000+ curated hotels</>}
      marketingDescription={<>Enjoy complimentary room upgrades when available, flexible check-in,<br />and seamless trip management.</>}
    >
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
    </AuthPageShell>
  );
}
