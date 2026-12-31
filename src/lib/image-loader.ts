import type { ImageLoaderProps } from "next/image";
import manifest from "./images.json";

type Entry = { hash: string; widths: number[] };

/** Maps an image to the closest file made by scripts/build-images.mjs. SVGs are served as they are. */
export default function imageLoader({ src, width }: ImageLoaderProps): string {
  if (src.endsWith(".svg")) return src;
  const entry = (manifest as Record<string, Entry>)[src];
  if (!entry) throw new Error(`No sizes for "${src}". Run "npm run images".`);
  const size = entry.widths.find((candidate) => candidate >= width) ?? entry.widths[entry.widths.length - 1];
  return `${src.replace("/assets/", "/media/").replace(/\.\w+$/, "")}.${entry.hash}.${size}.avif`;
}
