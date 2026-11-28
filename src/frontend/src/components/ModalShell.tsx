import type { HTMLAttributes, ReactNode } from "react";

type ModalShellProps = Pick<
    HTMLAttributes<HTMLDivElement>,
    "role" | "aria-modal" | "aria-labelledby"
> & {
    children: ReactNode;
    className?: string;
};

export default function ModalShell({
    children,
    className,
    role,
    "aria-modal": ariaModal,
    "aria-labelledby": ariaLabelledBy,
}: ModalShellProps) {
    return (
        <div
            className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4${className ? ` ${className}` : ""}`}
            role={role}
            aria-modal={ariaModal}
            aria-labelledby={ariaLabelledBy}
        >
            {children}
        </div>
    );
}
