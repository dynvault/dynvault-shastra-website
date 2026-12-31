/**
 * Serves the growers' videos in parts (a Cloudflare Pages Function, run only
 * for /assets/testimonials/*). Safari plays a video only from a server that
 * answers byte-range requests, and Pages itself always sends the whole file.
 * public/_headers does not apply to functions, so the headers are set here.
 */
type Context = { request: Request; env: { ASSETS: { fetch(input: Request | string): Promise<Response> } } };

const HEADERS = {
  "Accept-Ranges": "bytes",
  "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
  "X-Content-Type-Options": "nosniff",
};

export async function onRequest({ request, env }: Context): Promise<Response> {
  const asset = await env.ASSETS.fetch(request);
  const headers = new Headers(asset.headers);
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") ?? "");
  if (request.method !== "GET" || asset.status !== 200 || !range || (!range[1] && !range[2])) {
    return new Response(asset.body, { status: asset.status, headers });
  }

  const file = await asset.arrayBuffer();
  const size = file.byteLength;
  // "bytes=-500" asks for the last 500 bytes.
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(file.slice(start, end + 1), { status: 206, headers });
}
