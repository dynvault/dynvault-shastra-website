/**
 * Runs at the end of `npm run build`. Writes out/preload.json: the files this
 * site opens with, in the order they are needed. The Dynvault site fetches
 * them ahead of a click in browsers that cannot open a whole page in the
 * background (Safari, Firefox): components/product-link.tsx there.
 *   page   styles, scripts, font and, for phones, the hero picture
 *   scene  the 3D code and models, for screens that show them
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

// Without the scripts only very old browsers run (noModule).
const html = readFileSync("out/index.html", "utf8").replace(/<script[^>]*nomodule[^>]*>/gi, "");
const find = (text, pattern) => [...new Set(text.match(pattern) ?? [])];

const page = find(html, /\/_next\/static\/[\w./~-]+\.(?:css|woff2|js)/g);
const code = page.filter((file) => file.endsWith(".js")).map((file) => readFileSync(`out${file}`, "utf8")).join("\n");
// Scripts the page's own scripts load later: three.js and the scenes.
const later = find(code, /static\/chunks\/[\w.~-]+\.js/g).map((file) => `/_next/${file}`).filter((file) => !page.includes(file));
// Models carry their version, as in next.config.ts.
const models = ["tracker.glb", "bark-cap.webp", "sandalwood-tree.glb"].map((name) => {
  const [address] = code.match(new RegExp(`/assets/models/${name.replace(".", "\\.")}\\?v=\\w+`)) ?? [];
  if (!address) throw new Error(`preload list: the address of ${name} was not found in the built scripts`);
  return address;
});
const poster = "/assets/tracker/tracker-hero.webp";

for (const file of [...page, ...later, ...models, poster]) {
  if (!existsSync(`out${file.split("?")[0]}`)) throw new Error(`preload list: ${file} is not in out/`);
}
writeFileSync("out/preload.json", JSON.stringify({ page, poster, scene: [...later, ...models] }));
console.log(`preload list: ${page.length + 1} page files, ${later.length + models.length} 3D files`);
