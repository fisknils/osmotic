/// <reference lib="dom" preserve="true" />

/**
 * Custom selector pseudo-classes, by name: a selector the pseudo-class stands for, or a
 * function that gets each candidate DOM element and the argument in parentheses (`null`
 * without one), and returns whether it matches.
 */
export type Pseudos = Record<string, string | ((element: Element, value?: string | null) => boolean)>;

/** Per-slot settings. A field left out falls back to the global option. */
export interface SlotConfig {
	/** Proxy URL for this slot's requests. */
	proxy?: string;
	/** `User-Agent` header for this slot's requests. */
	userAgent?: string;
	/** Milliseconds to wait before each of this slot's requests. */
	delay?: number;
	/** Extra headers, applied over the global ones. */
	headers?: Record<string, string>;
	/** Most milliseconds one of this slot's page requests may take; `0` for no limit. */
	timeout?: number;
}

/** A concurrent request slot. */
export interface Slot extends SlotConfig {
	/** Index of the slot, in the order of {@link OsmoticOptions.slots}. */
	id: number;
}

/** Options for `Osmotic.config()`. */
export interface OsmoticOptions {
	/**
	 * Maximum parallel requests. Ignored when `slots` is set.
	 * @defaultValue `4`
	 */
	concurrency: number;
	/**
	 * Maximum number of fetch attempts per run.
	 * @defaultValue `100`
	 */
	maxPages: number;
	/**
	 * Milliseconds to wait before each request.
	 * @defaultValue `0`
	 */
	delay: number;
	/**
	 * Most milliseconds a page request may take, from sending it until its body is read,
	 * fetch middleware included; `0` for no limit. Waiting for a slot, `delay` and
	 * `Crawl-delay` don't count. A request that runs out of time is aborted and fails with a
	 * `TimeoutError`, reported as an `error` event. robots.txt requests keep their own
	 * 10-second limit.
	 * @defaultValue `0`
	 */
	timeout: number;
	/**
	 * `User-Agent` header. The default names osmotic and its version, and links to its homepage
	 * for site owners; robots.txt groups for `osmotic` apply to it.
	 * @defaultValue `'osmotic/<version> (+https://github.com/fisknils/osmotic)'`
	 */
	userAgent: string;
	/**
	 * Extra headers for every request.
	 * @defaultValue `{}`
	 */
	headers: Record<string, string>;
	/**
	 * Custom selector pseudo-classes.
	 * @defaultValue `{}`
	 */
	pseudos: Pseudos;
	/**
	 * Per-slot settings, one object per concurrent slot.
	 * @defaultValue `null`
	 * @example
	 * ```ts
	 * [{ proxy: 'http://p1:8080', userAgent: 'UA 1', delay: 500 }, { proxy: 'http://p2:8080' }]
	 * ```
	 */
	slots: SlotConfig[] | null;
	/**
	 * Skip URLs disallowed by the site's `robots.txt`.
	 * @defaultValue `true`
	 */
	respectRobots: boolean;
	/**
	 * Space requests to a site by its `Crawl-delay`, across all slots.
	 * @defaultValue `true`
	 */
	respectCrawlDelay: boolean;
	/**
	 * User agent to match in `robots.txt`. Defaults to `userAgent`.
	 * @defaultValue `null`
	 */
	robotsUserAgent: string | null;
	/**
	 * Return URL attributes from `set()` (`href`, `src` and so on) as absolute URLs.
	 * @defaultValue `true`
	 */
	resolveUrls: boolean;
}
