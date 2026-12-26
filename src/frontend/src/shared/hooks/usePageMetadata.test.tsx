import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { usePageMetadata } from "./usePageMetadata";

describe("usePageMetadata", () => {
    afterEach(() => {
        document.title = "Test";
        document
            .querySelectorAll("meta[data-testid='page-metadata']")
            .forEach((element) => element.remove());
        document.head
            .querySelectorAll(
                'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]',
            )
            .forEach((element) => {
                if (!element.hasAttribute("content")) element.remove();
            });
    });

    it("restores metadata values after the route hook unmounts", () => {
        document.title = "Previous title";
        const description = document.createElement("meta");
        description.setAttribute("name", "description");
        description.setAttribute("content", "Previous description");
        document.head.appendChild(description);

        const { unmount } = renderHook(() =>
            usePageMetadata({
                title: "Hotel - Rezerv",
                description: "Hotel details.",
            }),
        );

        expect(document.title).toBe("Hotel - Rezerv");
        expect(
            document
                .querySelector<HTMLMetaElement>('meta[name="description"]')
                ?.content,
        ).toBe("Hotel details.");
        expect(
            document
                .querySelector<HTMLMetaElement>('meta[property="og:url"]')
                ?.content,
        ).toBe(window.location.href);

        unmount();

        expect(document.title).toBe("Previous title");
        expect(
            document
                .querySelector<HTMLMetaElement>('meta[name="description"]')
                ?.content,
        ).toBe("Previous description");
    });
});
