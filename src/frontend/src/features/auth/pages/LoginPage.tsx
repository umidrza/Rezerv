import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

import ErrorMessage from "../../../components/ErrorMessage";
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
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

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
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      <section className="relative flex min-h-screen flex-col bg-[#fafafa] px-6 py-8 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src="/images/icon.png" alt="" className="h-9 w-9 object-contain" />
            <span className="text-[20px] font-semibold tracking-[-0.15px] text-[#f97316]">Rezerv</span>
          </Link>
          <Link to="/" className="flex items-center gap-1 text-[13px] font-medium tracking-[0.1px] text-[#52525b]">
            <ArrowLeft size={18} />
            Back to Home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[448px] flex-1 flex-col justify-center py-10">
          <div>
            <h1 className="text-[32px] font-bold leading-10 tracking-[-0.4px] text-[#18181b]">Welcome back</h1>
            <p className="mt-1 max-w-[448px] text-[14px] leading-5 text-[#52525b]">
              Sign in to manage your hotel reservations,<br className="hidden sm:block" /> saved stays, and member rates.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label htmlFor="email" className="block">
              <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-[#18181b]">Email address</span>
              <span className="relative block">
                <Mail size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="elena.rostova@example.com"
                  required
                  autoComplete="email"
                  className="h-[37px] w-full rounded-[10px] border border-[#e4e4e7] bg-[#fafafa] pl-[41px] pr-3 text-[14px] text-[#18181b] outline-none placeholder:text-[#71717a] focus:border-[#c84b09] focus:ring-2 focus:ring-[#fff7ed]"
                />
              </span>
            </label>

            <label htmlFor="password" className="block">
              <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-[#18181b]">Password</span>
              <span className="relative block">
                <LockKeyhole size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="h-[37px] w-full rounded-[10px] border border-[#e4e4e7] bg-[#fafafa] pl-[41px] pr-11 text-[14px] text-[#18181b] outline-none placeholder:text-[#71717a] focus:border-[#c84b09] focus:ring-2 focus:ring-[#fff7ed]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-[10px] text-[#71717a]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            <div className="flex h-[18px] items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium tracking-[0.1px] text-[#52525b]">
                <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="sr-only" />
                <span className={`flex size-[18px] items-center justify-center rounded-[5px] border ${rememberMe ? "border-[#c84b09] bg-[#c84b09] text-white" : "border-[#e4e4e7] bg-white"}`}>
                  {rememberMe && <span className="block h-2 w-1 rotate-45 border-b-2 border-r-2" />}
                </span>
                Remember me
              </label>
              <Link to="/forgot-password" className="text-[13px] font-medium tracking-[0.1px] text-[#783200]">Forgot password?</Link>
            </div>

            {error && <ErrorMessage message={error} />}

            <button
              type="submit"
              disabled={loading}
              aria-label={loading ? "Signing in..." : "Sign in"}
              className="h-11 w-full rounded-[10px] bg-[#c84b09] text-[14px] font-semibold text-white transition hover:bg-[#9f3b07] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Login"}
            </button>

            <div className="flex items-center py-1">
              <span className="h-px flex-1 bg-[#e4e4e7]" />
              <span className="px-3 text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">or</span>
              <span className="h-px flex-1 bg-[#e4e4e7]" />
            </div>

            <button type="button" className="flex h-[46px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white text-[14px] font-semibold text-[#18181b]">
              <img src="/images/google-logo.svg" alt="" className="h-[18px] w-[18px]" />
              Continue with Google
            </button>
          </form>

          <p className="mt-6 text-center text-[14px] text-[#52525b]">
            New to Rezerv?{" "}
            <Link to="/register" className="font-semibold text-[#783200]">Create an account</Link>
          </p>
        </div>

        <p className="text-[12px] font-semibold leading-4 tracking-[0.2px] text-[#71717a]">
          © 2026 Rezerv Hospitality Inc. Protected by 256-bit TLS encryption.
        </p>
      </section>

      <aside className="relative hidden min-h-screen overflow-hidden bg-[#18181b] lg:block">
        <img src="/images/login-lobby.png" alt="Sunlit boutique hotel lobby lounge" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#18181b]/10" />
        <div className="absolute bottom-12 left-12 right-12 mx-auto max-w-[512px] rounded-[16px] border border-white/20 bg-[#18181b]/80 px-6 py-6">
          <span className="inline-flex rounded-full bg-[#c84b09] px-3 py-1 text-[12px] font-semibold tracking-[0.2px] text-white">Rezerv Member Benefits</span>
          <h2 className="mt-2 text-[24px] font-bold leading-8 tracking-[-0.25px] text-white">
            Unlock instant member savings<br />at 12,000+ curated hotels
          </h2>
          <p className="mt-2 text-[14px] leading-5 text-white">
            Enjoy complimentary room upgrades when available, flexible check-in,<br />and seamless trip management.
          </p>
        </div>
      </aside>
    </div>
  );
}
