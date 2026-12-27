import { LogOut } from "lucide-react";
import { Link } from "react-router";
import { authActionLinks } from "../../navigation";

interface NavbarActionsProps {
  isLoading: boolean;
  isAuthenticated: boolean;
  onLogout: () => void;
  mobile?: boolean;
  onNavigate?: () => void;
}

export default function NavbarActions({
  isLoading,
  isAuthenticated,
  onLogout,
  mobile = false,
  onNavigate,
}: NavbarActionsProps) {
  if (isLoading) {
    return <span className={mobile ? "py-3 text-sm text-slate-500" : "text-sm text-slate-500"}>{mobile ? "Checking session..." : "Loading..."}</span>;
  }

  if (isAuthenticated) {
    return (
      <button
        type="button"
        onClick={onLogout}
        className={mobile ? "flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-[#52525b] hover:bg-[#f4f4f5]" : "inline-flex h-9 items-center gap-2 rounded-[10px] px-3 text-[14px] font-semibold text-[#52525b] transition hover:bg-[#f4f4f5]"}
      >
        <LogOut size={16} />
        Logout
      </button>
    );
  }

  if (mobile) {
    return (
      <>
        <Link to={authActionLinks.login.to} onClick={onNavigate} className="rounded-[10px] border border-[#e4e4e7] px-4 py-2.5 text-center text-sm font-semibold text-[#18181b]">{authActionLinks.login.label}</Link>
        <Link to={authActionLinks.register.to} onClick={onNavigate} className="rounded-[10px] bg-[#c84b09] px-4 py-2.5 text-center text-sm font-semibold text-white">{authActionLinks.register.label}</Link>
      </>
    );
  }

  return (
    <>
      <Link to={authActionLinks.login.to} className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#e4e4e7] bg-white px-4 text-[14px] font-semibold text-[#18181b] transition hover:bg-[#fafafa]">{authActionLinks.login.label}</Link>
      <Link to={authActionLinks.register.to} className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[#c84b09] px-4 text-[14px] font-semibold text-white transition hover:bg-[#9f3b07]">{authActionLinks.register.label}</Link>
    </>
  );
}
