import { useEffect, useRef } from "react";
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
    const shellRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const shell = shellRef.current;
        const focusable = shell?.querySelector<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

        focusable?.focus();

        return () => {
            if (previouslyFocused?.isConnected) {
                previouslyFocused.focus();
            }
        };
    }, []);

    return (
        <div
            ref={shellRef}
            className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4${className ? ` ${className}` : ""}`}
            role={role}
            aria-modal={ariaModal}
            aria-labelledby={ariaLabelledBy}
        >
            {children}
        </div>
    );
}
