import { scrollToHash, scrollToY } from "./scroll";

/**
 * Where the page opens: a refresh (or Back) returns to the exact place it
 * was left, a link to a section (/#gateway) opens on that section.
 *
 * The browser cannot do this by itself here: the pinned scroll stories add
 * several screens of length only after the page's scripts have run, so the
 * place it picks beforehand ends up in an earlier section. So the page
 * lands itself, again after each of those changes, and stays hidden for
 * that moment, so that no other section flashes by.
 */
const KEY = "shastra:scroll";
/** Stop correcting after this long, or as soon as the visitor moves. */
const LANDING_MS = 4000;
/** The length has settled once it has not changed for this long. */
const SETTLED_MS = 320;

/**
 * Runs in <head>, before the first paint: marks the page as landing
 * (html[data-landing] hides its content, globals.css), with its own time
 * limit in case nothing else runs.
 */
export const LANDING_SCRIPT = `(function(d){try{
var n=performance.getEntriesByType("navigation")[0],y=n&&n.type!=="navigate"?+sessionStorage.getItem("${KEY}"):0;
history.scrollRestoration="manual";
if(y>1||(location.hash.length>1&&!(n&&n.type!=="navigate"&&sessionStorage.getItem("${KEY}")!==null))){d.setAttribute("data-landing","");setTimeout(function(){d.removeAttribute("data-landing")},2500)}
}catch(e){}})(document.documentElement)`;

function savedPlace(): number | null {
  try {
    const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    const saved = sessionStorage.getItem(KEY);
    return navigation && navigation.type !== "navigate" && saved !== null ? Number(saved) : null;
  } catch {
    return null; // storage is blocked: open at the top, or at the link's section
  }
}

/** Starts landing the page. Call `update` whenever the page's length has changed and been measured. */
export function startLanding() {
  const place = savedPlace();
  const hash = location.hash.length > 1 ? location.hash : null;
  let active = place !== null || hash !== null;
  let settled = 0;

  const show = () => document.documentElement.removeAttribute("data-landing");
  const finish = () => {
    active = false;
    show();
  };
  const update = () => {
    if (!active) return;
    if (place !== null) scrollToY(place, true);
    else if (hash) scrollToHash(hash, true);
    window.clearTimeout(settled);
    settled = window.setTimeout(show, SETTLED_MS);
  };
  const save = () => {
    try {
      sessionStorage.setItem(KEY, String(Math.round(window.scrollY)));
    } catch {
      // storage is blocked: a refresh opens at the top
    }
  };

  const limit = window.setTimeout(finish, LANDING_MS);
  const moves = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  for (const move of moves) window.addEventListener(move, finish, { passive: true, once: true });
  window.addEventListener("pagehide", save);

  return {
    update,
    stop: () => {
      window.clearTimeout(limit);
      window.clearTimeout(settled);
      for (const move of moves) window.removeEventListener(move, finish);
      window.removeEventListener("pagehide", save);
      show();
    },
  };
}
