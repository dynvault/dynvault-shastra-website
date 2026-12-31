import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export const dynamic = "force-static";

/** Crawlers are turned away until the owner approves indexing (site.allowIndexing). */
export default function robots(): MetadataRoute.Robots {
  if (!site.allowIndexing) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: site.url ? new URL("/sitemap.xml", site.url).toString() : undefined,
  };
}
