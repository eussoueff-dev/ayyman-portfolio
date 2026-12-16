import type { APIRoute } from "astro";

import { CASE_STUDIES } from "../data/case-studies";
import { PORTFOLIO } from "../data/portfolio";
import { SITE_META } from "../lib/site-meta";

/** Every public page. The 404 page is left out on purpose. */
const SITEMAP_PATHS = ["/", ...CASE_STUDIES.map(({ href }) => href), PORTFOLIO.resumeUrl] as const;

export const GET: APIRoute = () => {
  const urls = SITEMAP_PATHS.map(
    (path) => `  <url><loc>${new URL(path, SITE_META.canonicalUrl).href}</loc></url>`,
  ).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
