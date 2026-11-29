import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAsyncData } from "./useAsyncData";

describe("useAsyncData", () => {
    it("reloads when a stable fetch callback identity changes", async () => {
        const fetchData = vi.fn(async (_signal: AbortSignal) => "loaded");
        const { result, rerender } = renderHook(
            ({ fetchData }) =>
                useAsyncData({
                    fetchData,
                    fallbackError: "Failed.",
                    initialData: "",
                }),
            { initialProps: { fetchData } },
        );

        await waitFor(() => {
            expect(result.current.loading).toBe(false);
            expect(result.current.data).toBe("loaded");
        });

        const replacementFetch = vi.fn(async (_signal: AbortSignal) => "reloaded");
        rerender({ fetchData: replacementFetch });

        await waitFor(() => {
            expect(result.current.data).toBe("reloaded");
        });
    });

    it("aborts an in-flight request when unmounted", async () => {
        let requestSignal: AbortSignal | undefined;
        const fetchData = vi.fn(
            (signal: AbortSignal) =>
                new Promise<string>((resolve) => {
                    requestSignal = signal;
                    signal.addEventListener("abort", () => resolve("stale"), {
                        once: true,
                    });
                }),
        );

        const { unmount } = renderHook(() =>
            useAsyncData({
                fetchData,
                fallbackError: "Failed.",
                initialData: "",
            }),
        );

        await waitFor(() => expect(requestSignal).toBeDefined());
        unmount();
        expect(requestSignal?.aborted).toBe(true);
    });

    it("ignores stale results after a manual reload", async () => {
        let resolveFirst!: (value: string) => void;
        let resolveSecond!: (value: string) => void;
        let callCount = 0;
        const fetchData = vi.fn(
            (_signal: AbortSignal) =>
                new Promise<string>((resolve) => {
                    callCount += 1;
                    if (callCount === 1) resolveFirst = resolve;
                    else resolveSecond = resolve;
                }),
        );

        const { result } = renderHook(() =>
            useAsyncData({
                fetchData,
                fallbackError: "Failed.",
                initialData: "",
            }),
        );

        await waitFor(() => expect(callCount).toBe(1));

        let secondLoad!: Promise<void>;
        act(() => {
            secondLoad = result.current.load();
        });

        await act(async () => {
            resolveSecond("new");
            await secondLoad;
        });

        await act(async () => {
            resolveFirst("old");
        });

        expect(result.current.data).toBe("new");
    });
});
