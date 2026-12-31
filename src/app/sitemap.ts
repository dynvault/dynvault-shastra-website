import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export const dynamic = "force-static";

/** The one page, listed only once indexing is approved and the production URL is set. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!site.allowIndexing || !site.url) return [];
  return [{ url: new URL("/", site.url).toString(), changeFrequency: "monthly", priority: 1 }];
}
