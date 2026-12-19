import type { APIRoute } from 'astro';
import { LINEAS, getSite } from '../lib/content';

// Public pages only; Keystatic routes stay out.
export const GET: APIRoute = async ({ site }) => {
  const { productos } = await getSite();
  const rutas = ['/', ...LINEAS.map((l) => `/${l.slug}`), '/catalogo', ...productos.map((p) => `/producto/${p.slug}`)];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rutas.map((r) => `  <url><loc>${new URL(r, site)}</loc></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
