import type { PageNode } from '../types/context.js';
import { crawlableUrl } from './crawlable-url.js';
import type { Selector } from './select.js';
import { splitSpec } from './split-spec.js';

// Unique absolute http(s) URLs found by spec ("selector@attr", attr defaults to href)
export function collectLinks(select: Selector, node: PageNode, spec: string, base: string): string[] {
	const [sel, attr = 'href'] = splitSpec(spec);
	const els = sel ? select.all(sel, node) : [node];
	const urls = new Set<string>();
	for (const el of els) {
		const raw = el.nodeType === 1 ? (el as Element).getAttribute(attr) : null;
		const url = raw && crawlableUrl(raw, base);
		if (url) urls.add(url);
	}
	return [...urls];
}
