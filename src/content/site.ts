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

/** Editorial chapter numbers, in page order. */
export const chapters = {
  problem: "01",
  solution: "02",
  howItWorks: "03",
  tracker: "04",
  gateway: "05",
  app: "06",
  value: "07",
  audience: "08",
} as const;

export type NavItem = { label: string; href: `#${string}`; index: string };

export const navItems: NavItem[] = [
  { label: "Solution", href: "#solution", index: chapters.solution },
  { label: "How it works", href: "#how-it-works", index: chapters.howItWorks },
  { label: "Tracker", href: "#tracker", index: chapters.tracker },
  { label: "Gateway", href: "#gateway", index: chapters.gateway },
  { label: "App", href: "#app", index: chapters.app },
];
