import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { UserRound } from "lucide-react";

import ErrorMessage from "../../../shared/components/ErrorMessage";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { registerUser } from "../api/authService";
import EmailField from "../../../shared/components/ui/EmailField";
import PasswordField from "../../../shared/components/ui/PasswordField";
import { routes } from "../../../shared/routing/routes";
import AuthPageShell from "../components/AuthPageShell";
import { Button } from "../../../shared/components/ui/button";
import { verifyEmailPath } from "../../../shared/routing/routes";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
      navigate(verifyEmailPath(email));
    } catch (err) {
      setError(
        getErrorMessage(err, "Something went wrong. Please try again."),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageShell
      title="Create an account"
      description="Join Rezerv and start planning your next stay."
      footer={<>Already have an account?{" "}<Link to={routes.login} className="font-semibold text-brand-accent-text">Sign in</Link></>}
      marketingBadge="Your next stay starts here"
      marketingTitle={<>Find your perfect stay<br />with Rezerv</>}
      marketingDescription={<>Discover handpicked hotels, manage your reservations,<br />and make every trip more memorable.</>}
    >
          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            <label htmlFor="fullName" className="block">
              <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-foreground">Full name</span>
              <span className="relative block">
                <UserRound size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Your full name"
                  required
                  autoComplete="name"
                  className="h-[37px] w-full rounded-[10px] border border-border bg-background pl-[41px] pr-3 text-[14px] text-foreground outline-none placeholder:text-muted-foreground focus:border-brand-primary focus:ring-2 focus:ring-ring"
                />
              </span>
            </label>

            <EmailField
              id="email"
              value={email}
              onChange={setEmail}
            />

            <PasswordField
              id="password"
              value={password}
              onChange={setPassword}
              placeholder="Create a password"
              autoComplete="new-password"
              label="Password"
              minLength={8}
              maxLength={128}
            />

            <PasswordField
              id="confirmPassword"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              label="Confirm password"
              minLength={8}
              maxLength={128}
            />

            {error && <ErrorMessage message={error} />}

            <Button
              type="submit"
              disabled={loading}
              aria-label={loading ? "Creating account..." : "Create account"}
              size="lg"
              className="h-11 w-full rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground text-[14px] font-semibold text-white hover:bg-brand-primary-dark"
            >
              {loading ? "Creating account..." : "Create account"}
            </Button>
          </form>
    </AuthPageShell>
  );
}
