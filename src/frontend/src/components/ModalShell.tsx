import { Dialog } from "radix-ui";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

type ModalShellProps = {
    children: ReactNode;
    className?: string;
    "aria-labelledby"?: string;
    onEscapeKeyDown: () => void;
};

export default function ModalShell({
    children,
    className,
    "aria-labelledby": ariaLabelledBy,
    onEscapeKeyDown,
}: ModalShellProps) {
    const previouslyFocused = useRef<HTMLElement | null>(null);

    useEffect(() => {
        previouslyFocused.current = document.activeElement as HTMLElement | null;
        return () => {
            if (previouslyFocused.current?.isConnected) {
                previouslyFocused.current.focus();
            }
        };
    }, []);

    return (
        <Dialog.Root open onOpenChange={(open) => !open && onEscapeKeyDown()}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
                <Dialog.Content
                    aria-modal="true"
                    aria-labelledby={ariaLabelledBy}
                    onEscapeKeyDown={(event) => {
                        event.preventDefault();
                        onEscapeKeyDown();
                    }}
                    onPointerDownOutside={(event) => event.preventDefault()}
                    className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 outline-none${className ? ` ${className}` : ""}`}
                >
                    {children}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
