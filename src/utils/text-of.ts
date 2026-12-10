import type { PageNode } from '../types/context.js';

// Text of a node and its descendants; a document's is its root element's (DOM gives null)
export function textOf(node: PageNode): string {
	return (node.nodeType === 9 ? (node as Document).documentElement?.textContent : node.textContent) ?? '';
}
