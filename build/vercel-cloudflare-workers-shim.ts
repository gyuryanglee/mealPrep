// Vercel does not provide Cloudflare Worker bindings. Exporting an empty
// environment keeps routes loadable so their existing error handling can
// return empty data or a 503 response when D1 is unavailable.
export const env: Record<string, never> = {};
