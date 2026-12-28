const shell = "creed-shell-" + version;
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(shell);
  await cache.addAll(assets.map(path => new Request(new URL(path, self.registration.scope), {cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith("creed-shell-") && name !== shell) await caches.delete(name);
  }
  await self.clients.claim();
})()));
async function offline(request, path) {
  const navigation = request.mode === "navigate";
  const file = navigation ? "index.html" : path;
  const id = /^(?:books\/([\w-]+)\/|search\/([\w-]+)\.json$)/.exec(file);
  const name = id ? "creed-book-" + (id[1] || id[2]) : shell;
  const response = await caches.match(new URL(file, self.registration.scope), {cacheName:name});
  if (!response) return Response.error();
  const range = request.headers.get("range");
  if (!range || !file.endsWith(".mp3")) return response;
  const blob = await response.blob();
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  if (!match) return response;
  const start = Number(match[1]), end = Math.min(blob.size - 1, Number(match[2] || blob.size - 1));
  if (start > end) return new Response(null, {status:416});
  return new Response(blob.slice(start, end + 1), {status:206, headers:{
    "Content-Type":"audio/mpeg", "Accept-Ranges":"bytes", "Content-Length":String(end-start+1),
    "Content-Range":"bytes " + start + "-" + end + "/" + blob.size
  }});
}
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const path = request.url.slice(self.registration.scope.length).split("?")[0];
  event.respondWith(fetch(request).catch(() => offline(request, path)));
});
