import { useCallback, useEffect, useRef } from "react";

type HistoryMode = "push" | "replace";

type LoadHotels = (
  pageNumber: number,
  signal?: AbortSignal,
  historyMode?: HistoryMode,
) => Promise<void>;

export function useHotelSearchController(loadHotels: LoadHotels) {
  const controllerRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(
    (pageNumber: number, historyMode: HistoryMode = "push") => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      void loadHotels(pageNumber, controller.signal, historyMode).finally(() => {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
      });
    },
    [loadHotels],
  );

  useEffect(() => {
    runSearch(1, "replace");
    return () => controllerRef.current?.abort();
  }, [runSearch]);

  return { runSearch };
}
