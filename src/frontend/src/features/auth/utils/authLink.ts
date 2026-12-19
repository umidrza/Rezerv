export function readAuthLinkFragment(hash: string = window.location.hash): URLSearchParams {
    return new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
}

export function removeSensitiveAuthLinkParameters(): void {
    const url = new URL(window.location.href);
    url.hash = "";
    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", url);
}
