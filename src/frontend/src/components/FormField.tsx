import type { ReactNode } from "react";

interface FormFieldProps {
    label: ReactNode;
    children: ReactNode;
    htmlFor?: string;
    className?: string;
    labelClassName?: string;
}

export default function FormField({
    label,
    children,
    htmlFor,
    className,
    labelClassName = "mb-2 block text-sm font-medium",
}: FormFieldProps) {
    return (
        <div className={className}>
            <label
                id={htmlFor ? `${htmlFor}-label` : undefined}
                htmlFor={htmlFor}
                className={labelClassName}
            >
                {label}
            </label>
            {children}
        </div>
    );
}
