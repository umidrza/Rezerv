import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useState } from "react";

interface PasswordFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  label: string;
  minLength?: number;
  maxLength?: number;
}

export default function PasswordField({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  label,
  minLength,
  maxLength,
}: PasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-[#18181b]">{label}</span>
      <span className="relative block">
        <LockKeyhole size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" />
        <input
          id={id}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required
          minLength={minLength}
          maxLength={maxLength}
          autoComplete={autoComplete}
          className="h-[37px] w-full rounded-[10px] border border-[#e4e4e7] bg-[#fafafa] pl-[41px] pr-11 text-[14px] text-[#18181b] outline-none placeholder:text-[#71717a] focus:border-[#c84b09] focus:ring-2 focus:ring-[#fff7ed]"
        />
        <button
          type="button"
          onClick={() => setShowPassword((visible) => !visible)}
          aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-[10px] text-[#71717a]"
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  );
}
