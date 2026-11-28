import type { InputHTMLAttributes } from "react";

const defaultClassName =
    "w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

export default function FormInput({
    className = defaultClassName,
    ...props
}: InputHTMLAttributes<HTMLInputElement>) {
    return <input {...props} className={className} />;
}
