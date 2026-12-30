import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const themeStorageKey = "rezerv-theme";

function getSystemPreference() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function applyTheme(isDark: boolean) {
  document.documentElement.classList.toggle("dark", isDark);
}

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    const colorScheme = window.matchMedia?.("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      const savedTheme = window.localStorage.getItem(themeStorageKey);
      const dark =
        savedTheme === "dark" ||
        (savedTheme !== "light" && getSystemPreference());
      applyTheme(dark);
      setIsDark(dark);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === themeStorageKey || event.key === null) {
        syncTheme();
      }
    };
    const handlePreferenceChange = () => {
      if (window.localStorage.getItem(themeStorageKey) === null) {
        syncTheme();
      }
    };

    colorScheme?.addEventListener("change", handlePreferenceChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      colorScheme?.removeEventListener("change", handlePreferenceChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const toggleTheme = () => {
    const nextIsDark = !isDark;
    window.localStorage.setItem(themeStorageKey, nextIsDark ? "dark" : "light");
    applyTheme(nextIsDark);
    setIsDark(nextIsDark);
  };

  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
