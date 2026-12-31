/**
 * The Dynvault site may open this page in the background before the visitor
 * clicks through (speculation rules). Such a page is not drawn yet, so time
 * spent waiting there says nothing about a slow device or network.
 */
const isPrerendering = () => "prerendering" in document && document.prerendering === true;

/** Runs `callback` once the page is really open (at once if it already is). Returns a cancel function. */
export function whenPageOpened(callback: () => void): () => void {
  if (!isPrerendering()) {
    callback();
    return () => {};
  }
  document.addEventListener("prerenderingchange", callback, { once: true });
  return () => document.removeEventListener("prerenderingchange", callback);
}

/** True while the page is loading in the background, with bandwidth to spare. */
export const loadingInBackground = isPrerendering;
