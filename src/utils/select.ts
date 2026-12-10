import { selectAll, selectOne, type Options } from 'css-select';
import type { PageNode } from '../types/context.js';
import type { Pseudos } from '../types/options.js';

const isTag = (node: Node): node is Element => node.nodeType === 1;
const childrenOf = (node: Node): Node[] => node.childNodes as unknown as Node[];

// How css-select walks DOM nodes; the same as linkedom's own querySelectorAll does
type Adapter = NonNullable<Options<Node, Element>['adapter']>;

const adapter: Adapter = {
	isTag,
	getAttributeValue: (el, name) => el.getAttribute(name) ?? undefined,
	getChildren: childrenOf,
	getName: (el) => el.localName,
	getParent: (node) => node.parentNode as Element | null,
	getSiblings: (node) => (node.parentNode ? childrenOf(node.parentNode) : [node]),
	prevElementSibling: (node) => (node as Element).previousElementSibling ?? null,
	getText: (node) => node.textContent ?? '',
	hasAttrib: (el, name) => el.hasAttribute(name),
	removeSubsets(nodes) {
		const set = new Set(nodes);
		return [...set].filter((node) => {
			for (let p = node.parentNode; p; p = p.parentNode) if (set.has(p)) return false;
			return true;
		});
	},
	equals: (a, b) => a === b,
};

// Runs osmotic's selectors on a page
export interface Selector {
	// Every element matching selector inside node, in document order
	all(selector: string, node: PageNode): Element[];
	// The first match, or null
	one(selector: string, node: PageNode): Element | null;
}

// A Selector with these pseudo-classes, run by css-select over DOM nodes
export function selector(pseudos: Pseudos): Selector {
	const options: Options<Node, Element> = { adapter, pseudos };
	return {
		all: (sel, node) => selectAll(sel, node, options),
		one: (sel, node) => selectOne(sel, node, options),
	};
}
