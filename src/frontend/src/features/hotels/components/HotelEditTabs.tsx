import { useRef } from "react";
import type { KeyboardEvent } from "react";
import { ArrowRight } from "lucide-react";

export type HotelEditTab =
  | "general"
  | "location"
  | "contact"
  | "seo"
  | "facilities"
  | "policies"
  | "images";

const tabs: { id: HotelEditTab; label: string }[] = [
  { id: "general", label: "General Information" },
  { id: "location", label: "Location" },
  { id: "contact", label: "Contact Info" },
  { id: "seo", label: "SEO & Public Info" },
  { id: "facilities", label: "Facilities" },
  { id: "policies", label: "Policies" },
  { id: "images", label: "Images" },
];

export default function HotelEditTabs({
  activeTab,
  onChange,
}: {
  activeTab: HotelEditTab;
  onChange: (tab: HotelEditTab) => void;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number;
    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % tabs.length;
        break;
      case "ArrowLeft":
        nextIndex = (index - 1 + tabs.length) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    onChange(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <nav
      aria-label="Hotel edit sections"
      role="tablist"
      className="mb-4 flex gap-1.5 overflow-x-auto pb-2"
    >
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`hotel-edit-tab-${tab.id}`}
            aria-controls="hotel-edit-panel"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border px-3 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              isActive
                ? "border-brand-primary bg-brand-primary dark:text-brand-primary-foreground text-white"
                : "border-input bg-card text-foreground hover:bg-background"
            }`}
          >
            {tab.label}
            {index > 3 && <ArrowRight size={12} aria-hidden="true" />}
          </button>
        );
      })}
    </nav>
  );
}
