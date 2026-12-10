import { isHttp } from './is-http.js';
import type { Selector } from './select.js';

// Base for relative links: the first <base href> if valid, else the page URL
export function pageBase(select: Selector, document: Document, pageUrl: string): string {
	const href = select.one('base[href]', document)?.getAttribute('href');
	if (!href) return pageUrl;
	try {
		const u = new URL(href, pageUrl);
		return isHttp(u) ? u.href : pageUrl;
	} catch {
		return pageUrl; // Malformed <base href> is ignored, as browsers do
	}
}
