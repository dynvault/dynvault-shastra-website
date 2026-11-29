export const site = {
  name: "SHASTRA",
  company: "DynVault Pvt Ltd",
  copyrightYear: 2026,
  title: "SHASTRA — A Heartbeat for Every Tree",
  description:
    "SHASTRA is a tree-protection system by DynVault. A tracker in the trunk sends a heartbeat every minute and alerts your phone when a tree is tilted, tampered with or goes silent.",
  /**
   * Content is derived from a confidential pitch deck and has not yet been
   * approved for public release, so search indexing stays off until it is.
   */
  allowIndexing: false,
  contact: {
    label: "Get in Touch",
    // TODO(owner): replace with the approved contact destination.
    href: "#contact",
  },
} as const;

export type NavItem = { label: string; href: `#${string}` };

export const navItems: NavItem[] = [
  { label: "Solution", href: "#solution" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Tracker", href: "#tracker" },
  { label: "Gateway", href: "#gateway" },
  { label: "App", href: "#app" },
];
