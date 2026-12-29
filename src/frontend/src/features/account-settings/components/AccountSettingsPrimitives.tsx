import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

export function SettingsCard({
  icon,
  title,
  description,
  trailing,
  className = "",
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  trailing?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`${className} rounded-[14px] border border-[#e4e4e7] bg-white p-5 shadow-sm sm:p-6`}>
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#fff7ed] text-[#c84b09]">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[14px] font-bold text-[#18181b]">{title}</h2>
          <p className="mt-1 text-[11px] leading-5 text-[#71717a]">
            {description}
          </p>
        </div>
        {trailing}
      </div>
      {children}
    </section>
  );
}

export function PasswordInput({
  label,
  value,
  onChange,
  autoComplete,
  minLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
}) {
  return (
    <label className="block text-[11px] font-semibold text-[#3f3f46]">
      {label}
      <input
        type="password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        minLength={minLength}
        required
        className="mt-1 h-10 w-full rounded-lg border border-[#e4e4e7] bg-white px-3 text-[12px] font-normal text-[#18181b] outline-none focus:border-[#c84b09] focus:ring-2 focus:ring-[#c84b09]/20"
      />
    </label>
  );
}

export function VerifiedChannel({
  icon,
  label,
  value,
  verified,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  verified: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="rounded-lg border border-[#f4f4f5] p-3">
      <div className="flex items-center gap-2 text-[12px] font-semibold text-[#27272a]">
        {icon}
        {label}
      </div>
      <p className="mt-1 truncate text-[11px] text-[#71717a]">{value}</p>
      <span
        className={`mt-2 inline-flex items-center gap-1 text-[10px] font-semibold ${
          verified ? "text-emerald-700" : "text-amber-700"
        }`}
      >
        {verified && <Check size={13} aria-hidden="true" />}
        {verified ? t("settings.verified") : t("settings.notVerified")}
      </span>
    </div>
  );
}

export function PreferenceToggle({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div>
        <p className="text-[11px] font-semibold text-[#27272a]">{label}</p>
        <p className="mt-0.5 text-[10px] leading-4 text-[#71717a]">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09] disabled:opacity-50 ${
          checked ? "bg-[#c84b09]" : "bg-[#d4d4d8]"
        }`}
      >
        <span
          className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export function PrimaryButton({
  type,
  disabled,
  children,
}: {
  type: "button" | "submit";
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="rounded-lg bg-[#c84b09] px-3 py-2.5 text-[11px] font-semibold text-white hover:bg-[#9f3b07] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
    >
      {children}
    </button>
  );
}
