import { useEffect } from "react";

interface PageMetadata {
    title: string;
    description: string;
}

function setMetaTag(
    attribute: "name" | "property",
    key: string,
    content: string,
) {
    let element = document.head.querySelector<HTMLMetaElement>(
        `meta[${attribute}="${key}"]`,
    );

    if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
    }

    element.setAttribute("content", content);
}

export function usePageMetadata({ title, description }: PageMetadata) {
    useEffect(() => {
        const previousTitle = document.title;
        document.title = title;
        setMetaTag("name", "description", description);
        setMetaTag("property", "og:title", title);
        setMetaTag(
            "property",
            "og:description",
            description,
        );
        setMetaTag("name", "twitter:title", title);
        setMetaTag(
            "name",
            "twitter:description",
            description,
        );
        setMetaTag("property", "og:url", window.location.href);

        return () => {
            document.title = previousTitle;
        };
    }, [title, description]);
}
