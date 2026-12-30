export const pagesOrigins = [
  "https://tannerrogalsky.com",
  "https://tannerrogalsky.github.io",
];

export function isAllowedOrigin(origin: string | null, url: URL) {
  return !!origin && (origin === url.origin || pagesOrigins.includes(origin));
}

export function corsHeaders(request: Request, url: URL): Headers {
  const headers = new Headers();
  const origin = request.headers.get("Origin");
  if (isAllowedOrigin(origin, url)) {
    headers.set("Access-Control-Allow-Origin", origin!);
    headers.set("Vary", "Origin");
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  }
  return headers;
}

export function jsonResponse(
  data: unknown,
  headers: Headers,
  status = 200
): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), {
    status,
    headers: responseHeaders,
  });
}
