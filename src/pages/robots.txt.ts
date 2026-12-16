import type { APIRoute } from "astro";

import { SITE_META } from "../lib/site-meta";

export const GET: APIRoute = () =>
  new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${new URL("/sitemap.xml", SITE_META.canonicalUrl).href}\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
