import type { InputHTMLAttributes } from "react";

const defaultClassName = "field-control";

export default function FormInput({
    className = defaultClassName,
    ...props
}: InputHTMLAttributes<HTMLInputElement>) {
    return <input {...props} className={className} />;
}
