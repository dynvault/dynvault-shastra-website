import { site } from "@/content/site";
import { whenPageOpened } from "./prerender";

/**
 * Coming from the Dynvault site. There the SHASTRA mark leaves the
 * pressed button, grows in the background and slides to the place it has in
 * this hero, on the hero's own ground (lib/cross-over.ts in dynvault-website). This page opens on that
 * same picture, html[data-arrival], and then brings in everything else.
 */
const ATTRIBUTE = "data-arrival";
/** The page shows itself after this long even if its scripts are slow. */
const HOLD_MS = 2500;

/** Runs in <head>, before the first paint. Not for a refresh, Back, or a link to a section.
 *  Two local copies (*.localhost) count as the two sites, to try it before publishing. */
export const ARRIVAL_SCRIPT = `(function(d){try{
var n=performance.getEntriesByType("navigation")[0],r=document.referrer&&new URL(document.referrer);
if(!r||(n&&n.type!=="navigate")||location.hash.length>1||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
if(r.hostname.replace(/^www\\./,"")!=="${new URL(site.dynvault.url).hostname}"&&!(/(^|\\.)localhost$/.test(location.hostname)&&/(^|\\.)localhost$/.test(r.hostname)&&r.host!==location.host))return;
d.setAttribute("${ATTRIBUTE}","");
var o=function(){setTimeout(function(){d.removeAttribute("${ATTRIBUTE}")},${HOLD_MS})};
document.prerendering?document.addEventListener("prerenderingchange",o,{once:true}):o()
}catch(e){}})(document.documentElement)`;

/**
 * Ends the opening picture once the page is really on screen. `onOpen` runs
 * in the same frame, to bring the content in. Returns a cancel function, or
 * null if the visitor did not come this way.
 */
export function openFromDynvault(mark: HTMLElement, onOpen: () => void): (() => void) | null {
  const root = document.documentElement;
  if (!root.hasAttribute(ATTRIBUTE)) return null;
  return whenPageOpened(() => {
    if (!root.hasAttribute(ATTRIBUTE)) return;
    const from = mark.getBoundingClientRect();
    root.setAttribute(ATTRIBUTE, "open");
    onOpen();
    const to = mark.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    // Wide windows: it already stands in its place. Phones: it glides down behind the tracker.
    if (Math.abs(x) + Math.abs(y) < 2) return;
    mark.animate(
      { translate: [`${x}px ${y}px`, "0px 0px"], scale: [from.height / to.height, 1] },
      { duration: 1100, easing: "cubic-bezier(0.5, 0, 0.16, 1)" },
    );
  });
}
