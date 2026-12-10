import { Osmotic, type Context, type FilterTest, type Page, type PageNode, type Pseudos } from '../src/index.cjs';

// Pages are DOM documents, and the current node is an element or the document
const page: Page = new Osmotic().loadPage('<p>Hi</p>', 'https://example.com/');
const doc: Document = page.document;
const node: Element | Document = page.node;
const asNode: PageNode = doc;
void [node, asNode];

// @ts-expect-error: there is no $ any more
void page.$;

const ctx: Context = { data: {}, ...page };
const text: string | null | undefined = ctx.document?.querySelector('h1')?.textContent;
void text;

// filter() functions get the node, the data and the document
new Osmotic().filter((n, data, document) => {
	const el: PageNode = n;
	const rank: unknown = data.rank;
	const title: string | undefined = document.title;
	void [el, rank, title];
	return true;
});
new Osmotic().filter(async (n) => (n as Element).id === '3');
// @ts-expect-error: a filter function returns a boolean
new Osmotic().filter(() => 'yes');
const asTest: FilterTest = (n: PageNode, data, document: Document) => document.contains(n);
void asTest;

// Pseudo-class functions get DOM elements
const pseudos: Pseudos = {
	sale: '.badge-sale',
	sku: (el, value) => el.getAttribute('data-sku') === value,
	long: (el) => el.children.length > 10,
};
new Osmotic().config({ pseudos });
// @ts-expect-error: elements have no attribs
new Osmotic().config({ pseudos: { old: (el) => el.attribs.href === '/' } });
