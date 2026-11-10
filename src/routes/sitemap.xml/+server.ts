import type { RequestHandler } from './$types';

const BASE = 'https://togetherly.hu';

const routes = [
	'',
	'/auth',
	'/terms',
	'/privacy'
];

export const GET: RequestHandler = async () => {
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
	.map(
		(r) => `  <url>
    <loc>${BASE}${r}</loc>
    <changefreq>monthly</changefreq>
    <priority>${r === '' ? '1.0' : '0.7'}</priority>
  </url>`
	)
	.join('\n')}
</urlset>`;

	return new Response(body, {
		headers: { 'Content-Type': 'application/xml' }
	});
};