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
  /**
   * The production address (e.g. https://…), set at build time with
   * NEXT_PUBLIC_SITE_URL once the domain is decided. It enables canonical
   * URLs, absolute social-preview links and the sitemap.
   */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? null,
  /**
   * Legal entity and contact details as supplied by the owner (2026-12-26).
   * The DPIIT recognition line was removed at the owner's request.
   */
  legalName: "DYNVAULT PRIVATE LIMITED",
  contact: {
    label: "Get in Touch",
    // Every "Get in Touch" lands on the footer, which holds the email and phone.
    href: "#contact",
    email: "connect.dynvault@gmail.com",
    phone: { display: "+91 78990 33043", href: "tel:+917899033043" },
  },
} as const;

export type NavItem = { label: string; href: `#${string}` };

export const navItems: NavItem[] = [
  { label: "Solution", href: "#solution" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Gateway", href: "#gateway" },
  { label: "App", href: "#app" },
  { label: "Stories", href: "#stories" },
];
