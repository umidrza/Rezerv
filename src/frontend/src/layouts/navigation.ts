import { routes } from "../shared/routing/routes";

export interface NavigationLink {
  label: string;
  to: string;
}

export const publicNavigationLinks: NavigationLink[] = [
  { label: "Home", to: routes.home },
  { label: "Explore Hotels", to: routes.hotels },
  { label: "About Us", to: routes.about },
  { label: "Contact", to: routes.contact },
  { label: "FAQ", to: routes.faq },
];

export const footerExploreLinks: NavigationLink[] = [
  { label: "All Hotels", to: routes.hotels },
];
