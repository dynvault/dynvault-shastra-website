export const site = {
  name: "SHASTRA",
  company: "DynVault Pvt Ltd",
  copyrightYear: 2026,
  title: "SHASTRA — A Heartbeat for Every Tree",
  description:
    "SHASTRA is a tree-protection system by DynVault. A tracker in the trunk sends a heartbeat every minute and alerts your phone when a tree is tilted, tampered with or goes silent.",
  /** On: the owner approved search indexing on 2026-12-31. */
  allowIndexing: true,
  /** The production address: canonical URL, social previews and sitemap. NEXT_PUBLIC_SITE_URL replaces it at build time. */
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://shastra.dynvault.in",
  /**
   * Legal entity and contact details as supplied by the owner (2026-12-26).
   * The DPIIT recognition line was removed at the owner's request.
   */
  /** The company site, linked from the panel that ends the page. */
  dynvault: { url: "https://dynvault.in/", label: "dynvault.in" },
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
  { label: "Home", href: "#top" },
  { label: "Solution", href: "#solution" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Gateway", href: "#gateway" },
  { label: "App", href: "#app" },
  { label: "Stories", href: "#stories" },
];
