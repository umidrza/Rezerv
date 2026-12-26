import { Mail } from "lucide-react";

interface EmailFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  label?: string;
}

export default function EmailField({
  id,
  value,
  onChange,
  placeholder = "you@example.com",
  autoComplete = "email",
  label = "Email address",
}: EmailFieldProps) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-[13px] font-medium tracking-[0.1px] text-[#18181b]">{label}</span>
      <span className="relative block">
        <Mail size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" />
        <input
          id={id}
          type="email"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required
          autoComplete={autoComplete}
          className="h-[37px] w-full rounded-[10px] border border-[#e4e4e7] bg-[#fafafa] pl-[41px] pr-3 text-[14px] text-[#18181b] outline-none placeholder:text-[#71717a] focus:border-[#c84b09] focus:ring-2 focus:ring-[#fff7ed]"
        />
      </span>
    </label>
  );
}
