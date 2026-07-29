export type UserRole = "admin" | "raw" | "shipment";

export const ROLE_COOKIE = "admin-role";

export function normalizeRole(role?: string | null): UserRole | null {
  if (role === "admin" || role === "raw" || role === "shipment") {
    return role;
  }
  return null;
}

export function getDefaultPathForRole(role: UserRole) {
  switch (role) {
    case "raw":
      return "/hammadde";
    case "shipment":
      return "/gemi";
    default:
      return "/";
  }
}

type NavItem = {
  href: string;
  label: string;
};

export function getNavItemsForRole(role: UserRole): NavItem[] {
  switch (role) {
    case "raw":
      return [{ href: "/hammadde", label: "Hammadde" }];
    case "shipment":
      return [{ href: "/gemi", label: "Gemi" }];
    default:
      return [
        { href: "/", label: "Ana Sayfa" },
        { href: "/gemi", label: "Gemi" },
        { href: "/hammadde", label: "Hammadde" },
      ];
  }
}

export function canAccessPath(role: UserRole, pathname: string) {
  if (role === "admin") return true;

  if (role === "raw") {
    if (pathname === "/hammadde") return true;
    if (pathname.startsWith("/hammadde/duzenle")) return true;
    return false;
  }

  if (role === "shipment") {
    return pathname === "/gemi" || pathname.startsWith("/gemi/");
  }

  return false;
}

export function canShowStokDuzenle(role: UserRole) {
  return role === "admin";
}
