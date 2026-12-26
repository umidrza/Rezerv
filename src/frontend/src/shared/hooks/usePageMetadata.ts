import { useEffect } from "react";

interface PageMetadata {
    title: string;
    description: string;
}

function setMetaTag(
    attribute: "name" | "property",
    key: string,
    content: string,
): { element: HTMLMetaElement; previousContent: string | null } {
    let element = document.head.querySelector<HTMLMetaElement>(
        `meta[${attribute}="${key}"]`,
    );
    const previousContent = element?.getAttribute("content") ?? null;

    if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
    }

    element.setAttribute("content", content);
    return { element, previousContent };
}

export function usePageMetadata({ title, description }: PageMetadata) {
    useEffect(() => {
        const previousTitle = document.title;
        document.title = title;
        const configuredSiteUrl = import.meta.env.VITE_SITE_URL?.trim();
        const canonicalUrl = configuredSiteUrl
            ? new URL(
                `${window.location.pathname}${window.location.search}`,
                configuredSiteUrl,
            ).toString()
            : window.location.href;
        const modifiedTags = [
            setMetaTag("name", "description", description),
            setMetaTag("property", "og:title", title),
            setMetaTag(
            "property",
            "og:description",
            description,
            ),
            setMetaTag("name", "twitter:title", title),
            setMetaTag(
            "name",
            "twitter:description",
            description,
            ),
            setMetaTag("property", "og:url", canonicalUrl),
        ];

        return () => {
            document.title = previousTitle;
            modifiedTags.forEach(({ element, previousContent }) => {
                if (previousContent === null) {
                    element.remove();
                } else {
                    element.setAttribute("content", previousContent);
                }
            });
        };
    }, [title, description]);
}
