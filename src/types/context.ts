/// <reference lib="dom" preserve="true" />

/** Fields collected along a branch of the chain. */
export type Data = Record<string, unknown>;

/**
 * The current position in a page: an element, or the document itself right after the page loads.
 * Read the document's text with `document.documentElement.textContent`, since a
 * `Document`'s own `textContent` is `null`.
 */
export type PageNode = Element | Document;

/** A loaded page and the current position in it. */
export interface Page {
	/**
	 * The page as a DOM document, parsed the way browsers parse HTML (with linkedom nodes).
	 * Its own `querySelector()` and `querySelectorAll()` take standard CSS selectors only, not
	 * osmotic's selector extras.
	 */
	document: Document;
	/** The current element; the document itself right after the page loads. */
	node: PageNode;
	/** The page URL, after redirects. */
	url: string;
	/** Base for relative links: `<base href>` if present, else {@link Page.url}. */
	base: string;
	/**
	 * The values fetch middleware attached to the page with `req.attach()`, frozen. Pages from
	 * `fetchPage()` always have it, `{}` when nothing was attached, so spreading one over a
	 * context clears the previous page's values. Pages from `loadPage()` don't, so spreading one
	 * keeps the current page's values and its release tracking.
	 */
	attached?: Readonly<Record<string, unknown>>;
}

/** State passed along the chain. The page fields are present once a page is loaded. */
export interface Context extends Partial<Page> {
	/** The fields collected so far on this branch, starting as `{}`. */
	data: Data;
}

/**
 * Continues the chain with the given context.
 *
 * @param ctx - The context for the rest of the chain; pass a new object to change it.
 * @returns A promise that settles when every branch below has finished.
 */
export type Next = (ctx: Context) => Promise<void>;

/**
 * A chain step. Call `next(ctx)` zero times to stop the branch, once to continue,
 * or several times to branch.
 *
 * @param ctx - The context: collected `data`, and the current page once one is loaded.
 * @param next - Continues the chain with a context.
 * @returns A promise that settles when the step and its branches are done; return
 * `next()`'s promise rather than awaiting it, so the page isn't kept alive meanwhile.
 */
export type Step = (ctx: Context, next: Next) => Promise<void>;
