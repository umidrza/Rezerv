import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";

import ErrorMessage from "../../../components/ErrorMessage";
import { registerUser } from "../../../services/authService";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await registerUser(fullName, email, password);
      navigate(`/verify-email?email=${encodeURIComponent(email)}&sent=1`);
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

        <div className="mx-auto flex w-full max-w-[448px] flex-1 flex-col justify-center py-8">
          <div>
            <h1 className="text-[32px] font-bold leading-10 tracking-[-0.4px] text-[#18181b]">Create an account</h1>
            <p className="mt-1 text-[14px] leading-5 text-[#52525b]">
              Join Rezerv and start planning your next stay.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            <label htmlFor="fullName" className="block">
              <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-[#18181b]">Full name</span>
              <span className="relative block">
                <UserRound size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" />
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Your full name"
                  required
                  autoComplete="name"
                  className="h-[37px] w-full rounded-[10px] border border-[#e4e4e7] bg-[#fafafa] pl-[41px] pr-3 text-[14px] text-[#18181b] outline-none placeholder:text-[#71717a] focus:border-[#c84b09] focus:ring-2 focus:ring-[#fff7ed]"
                />
              </span>
            </label>

            <label htmlFor="email" className="block">
              <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-[#18181b]">Email address</span>
              <span className="relative block">
                <Mail size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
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
                  placeholder="Create a password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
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

            <label htmlFor="confirmPassword" className="block">
              <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-[#18181b]">Confirm password</span>
              <span className="relative block">
                <LockKeyhole size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  className="h-[37px] w-full rounded-[10px] border border-[#e4e4e7] bg-[#fafafa] pl-[41px] pr-11 text-[14px] text-[#18181b] outline-none placeholder:text-[#71717a] focus:border-[#c84b09] focus:ring-2 focus:ring-[#fff7ed]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-[10px] text-[#71717a]"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {error && <ErrorMessage message={error} />}

            <button
              type="submit"
              disabled={loading}
              aria-label={loading ? "Creating account..." : "Create account"}
              className="h-11 w-full rounded-[10px] bg-[#c84b09] text-[14px] font-semibold text-white transition hover:bg-[#9f3b07] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-5 text-center text-[14px] text-[#52525b]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#783200]">Sign in</Link>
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
          <span className="inline-flex rounded-full bg-[#c84b09] px-3 py-1 text-[12px] font-semibold tracking-[0.2px] text-white">Your next stay starts here</span>
          <h2 className="mt-2 text-[24px] font-bold leading-8 tracking-[-0.25px] text-white">
            Find your perfect stay<br />with Rezerv
          </h2>
          <p className="mt-2 text-[14px] leading-5 text-white">
            Discover handpicked hotels, manage your reservations,<br />and make every trip more memorable.
          </p>
        </div>
      </aside>
    </div>
  );
}
