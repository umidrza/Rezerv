import {
  Bell,
  BedDouble,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  ClipboardCheck,
  CircleHelp,
  Heart,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { routes } from "../shared/routing/routes";

export type NavigationRole = "Admin" | "Customer" | "HotelManager";
export type NavigationPlacement = "header" | "sidebar" | "account-menu";

export interface NavigationLink {
  label: string;
  to: string;
  translationKey?: string;
}

export interface ExternalNavigationLink {
  label: string;
  href: string;
  translationKey?: string;
}

export const brandNavigationLink: NavigationLink = {
  label: "Rezerv home",
  to: routes.home,
};

interface AuthenticatedNavigationBase {
  label: string;
  translationKey?: string;
  icon: LucideIcon;
  placements: readonly NavigationPlacement[];
  roles?: readonly NavigationRole[];
  sidebarSection?: string;
  activePathPatterns?: readonly RegExp[];
}

export interface RouteAuthenticatedNavigationLink
  extends AuthenticatedNavigationBase {
  to: string;
}

export interface ExternalAuthenticatedNavigationLink
  extends AuthenticatedNavigationBase {
  href: string;
}

export type AuthenticatedNavigationLink =
  | RouteAuthenticatedNavigationLink
  | ExternalAuthenticatedNavigationLink;

export function matchesNavigationPath(
  link: AuthenticatedNavigationLink,
  pathname: string,
): boolean {
  return (
    "to" in link &&
    (link.to === pathname ||
      link.activePathPatterns?.some((pattern) => pattern.test(pathname)) === true)
  );
}

export const hotelSearchLink: NavigationLink = {
  label: "Explore Hotels",
  to: routes.hotels,
  translationKey: "nav.searchHotels",
};

export const searchStaysActionLink: NavigationLink = {
  label: "Search Stays",
  to: routes.hotels,
};

export const publicNavigationLinks: NavigationLink[] = [
  { label: "Home", to: brandNavigationLink.to },
  hotelSearchLink,
  { label: "About", to: routes.about },
  { label: "Contact", to: routes.contact },
  { label: "Help & Support", to: routes.support, translationKey: "nav.support" },
  { label: "FAQ", to: routes.faq },
];

export const notificationsNavigationLink: RouteAuthenticatedNavigationLink = {
  label: "Notifications",
  to: routes.notifications,
  translationKey: "nav.notifications",
  icon: Bell,
  placements: ["sidebar"],
  sidebarSection: "Account",
};

export const authenticatedNavigationLinks: AuthenticatedNavigationLink[] = [
  {
    label: "Explore Hotels",
    to: routes.hotels,
    icon: Search,
    placements: ["header"],
  },
  {
    label: "Dashboard",
    to: routes.dashboard,
    translationKey: "nav.dashboard",
    icon: LayoutDashboard,
    placements: ["sidebar", "account-menu"],
    sidebarSection: "Overview",
  },
  {
    label: "Hotels",
    to: routes.myHotels,
    translationKey: "nav.hotels",
    icon: BriefcaseBusiness,
    roles: ["Admin", "HotelManager"],
    placements: ["header", "sidebar"],
    sidebarSection: "Hotel Management",
  },
  {
    label: "Add New Hotel",
    to: routes.newHotel,
    icon: Building2,
    roles: ["HotelManager"],
    placements: ["sidebar"],
    sidebarSection: "Hotel Management",
  },
  {
    label: "Hotel Registrations",
    to: routes.hotelRegistrations,
    icon: ClipboardCheck,
    roles: ["Admin"],
    placements: ["sidebar"],
    sidebarSection: "Hotel Management",
  },
  {
    label: "Room Availability",
    to: routes.roomAvailability,
    icon: CalendarDays,
    roles: ["Admin", "HotelManager"],
    placements: ["sidebar"],
    sidebarSection: "Room Management",
    activePathPatterns: [/^\/room-types\/[^/]+\/availability$/],
  },
  {
    label: "Room Types",
    to: routes.roomTypes,
    icon: BedDouble,
    roles: ["Admin", "HotelManager"],
    placements: ["sidebar"],
    sidebarSection: "Room Management",
    activePathPatterns: [
      /^\/room-types\/(?!new$)(?![^/]+\/availability$)[^/]+(?:\/.*)?$/,
    ],
  },
  {
    label: "Add Room Type",
    to: routes.newRoomType,
    icon: Plus,
    roles: ["Admin", "HotelManager"],
    placements: ["sidebar"],
    sidebarSection: "Room Management",
  },
  {
    label: "All Bookings",
    to: routes.reservations,
    icon: ClipboardList,
    roles: ["Admin", "HotelManager"],
    placements: ["sidebar"],
    sidebarSection: "Reservations",
    activePathPatterns: [
      /^\/hotels\/[^/]+\/bookings$/,
      /^\/bookings\/[^/]+$/,
    ],
  },
  notificationsNavigationLink,
  {
    label: "Profile",
    to: routes.profile,
    translationKey: "nav.profile",
    icon: UserRound,
    placements: ["sidebar", "account-menu"],
  },
  {
    label: "Bookings",
    to: routes.myBookings,
    translationKey: "nav.bookings",
    icon: BriefcaseBusiness,
    roles: ["Customer"],
    placements: ["header", "sidebar"],
    sidebarSection: "Your Stays",
  },
  {
    label: "Favorites",
    to: routes.myFavorites,
    translationKey: "nav.favorites",
    icon: Heart,
    roles: ["Customer"],
    placements: ["header", "sidebar"],
  },
  {
    label: "Help & Support",
    to: routes.support,
    translationKey: "nav.support",
    icon: CircleHelp,
    placements: ["header"],
  },
  {
    label: "Account Settings",
    to: routes.accountSettings,
    translationKey: "nav.settings",
    icon: Settings,
    placements: ["sidebar", "account-menu"],
  },
];

export const authActionLinks = {
  login: { label: "Login", to: routes.login, translationKey: "nav.login" },
  register: {
    label: "Register",
    to: routes.register,
    translationKey: "nav.register",
  },
} as const;

export const footerNavigationLinks: {
  explore: NavigationLink[];
  account: NavigationLink[];
  contact: (NavigationLink | ExternalNavigationLink)[];
} = {
  explore: [
    { label: "All Hotels", to: routes.hotels },
    { label: "About Us", to: routes.about },
    { label: "FAQ", to: routes.faq },
    { label: "Help & Support", to: routes.support },
  ],
  account: [
    { label: "Sign In", to: authActionLinks.login.to },
    { label: "Customer Dashboard", to: routes.dashboard },
    { label: "My Bookings", to: routes.myBookings },
    { label: "Privacy & Terms", to: routes.legal },
  ],
  contact: [
    { label: "Contact Support", to: routes.contact },
    { label: "support@rezerv.travel", href: "mailto:support@rezerv.travel" },
    { label: "+1 (800) 555-0194", href: "tel:+18005550194" },
  ],
};
