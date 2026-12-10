import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Osmotic, type Step } from '../src/index.cjs';
import { archive, archivePage, heapUsed, LiveSet, openSite, peakHeap } from './helpers/index.js';

// Record the DOM of every page reaching this step, without keeping it alive
const track =
	(pages: LiveSet<Document>): Step =>
	(ctx, next) => {
		pages.add(new URL(ctx.url!).pathname + new URL(ctx.url!).search, ctx.document!);
		return next(ctx);
	};

test('a long crawl keeps only the pages it is working on in memory', async (t) => {
	const site = await openSite(t, archive({ pages: 30 }));
	const pages = new LiveSet<Document>();
	const mostAlive: number[] = [];
	await Osmotic.get(site.url(archivePage(1)))
		.recurse('a.older@href')
		.use(track(pages))
		.use(async (ctx, next) => {
			mostAlive.push((await pages.alive()).length);
			return next(ctx);
		})
		.run();
	assert.equal(mostAlive.length, 30);
	assert.deepEqual(mostAlive, Array(30).fill(1), `page DOMs alive at each page: ${mostAlive.join(', ')}`);
});

for (const command of ['follow', 'recurse'] as const) {
	test(`a page's DOM is released while requests for its links wait for a slot (${command})`, async (t) => {
		const site = await openSite(t, archive({ pages: 1, articles: 20 }));
		const pages = new LiveSet<Document>();
		const listingAlive: boolean[] = [];
		await Osmotic.get(site.url(archivePage(1)))
			.use(track(pages))
			[command]('article a@href')
			.use(async (ctx, next) => {
				// recurse() also continues on the listing page itself, which is alive then
				if (new URL(ctx.url!).pathname !== archivePage(1)) {
					listingAlive.push((await pages.alive()).includes(archivePage(1)));
				}
				return next(ctx);
			})
			.config({ concurrency: 1 })
			.run();
		assert.equal(listingAlive.length, 20);
		assert.deepEqual(listingAlive, Array(20).fill(false), 'the listing page is collected before its articles finish');
	});
}

// osmotic copies attribute values (detach() in src/utils/pick.ts), because V8 can keep a short
// substring as a slice of the whole page. The parser may build new strings anyway, so this
// guards the outcome rather than detach() itself.
test("extracted values don't keep the pages' HTML alive", async (t) => {
	const crawl = (site: { url(path: string): string }, rows: unknown[]) =>
		Osmotic.get(site.url(archivePage(1)))
			.follow('article a@href')
			.set({ slug: 'article@data-slug' }) // At least 13 characters, so V8 may keep it as a slice of the HTML
			.data((d) => void rows.push(d))
			.config({ concurrency: 4 })
			.run();
	const site = await openSite(t, archive({ pages: 1, articles: 10, padding: 1_000_000 }));
	// linkedom's per-node bookkeeping stays sized to the most nodes alive at once, so crawl once
	// to reach that peak first; it isn't memory kept by the values
	await crawl(site, []);
	const rows: unknown[] = [];
	const before = await heapUsed();
	await crawl(site, rows);
	const kept = (await heapUsed()) - before;
	assert.equal(rows.length, 10);
	assert.ok(kept < 3_000_000, `${(kept / 1e6).toFixed(1)} MB kept for 10 short values from 10 MB of pages`);
});

// The peak heap of crawling an archive with `listings` listing pages of 20 articles each
async function crawlPeak(t: { after(fn: () => unknown): void }, listings: number): Promise<number> {
	const site = await openSite(t, archive({ pages: listings, articles: 20, padding: 50_000 }));
	return peakHeap((sample) =>
		Osmotic.get(site.url(archivePage(1)))
			.recurse('a.older@href')
			.follow('article a@href')
			.set({ slug: 'article@data-slug', title: 'h1' })
			.use(sample)
			.config({ concurrency: 4, maxPages: 1000 })
			.run(),
	);
}

test('memory stays flat as a crawl gets longer', async (t) => {
	await crawlPeak(t, 1); // Warm-up: one-time costs, such as compiling code, would count against the first crawl
	const short = await crawlPeak(t, 2); // 42 pages
	const long = await crawlPeak(t, 8); // 168 pages
	const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
	// Without a leak the difference stays under 0.6 MB; keeping 12 kB per page adds 1.5 MB
	assert.ok(
		long - short < 1_500_000,
		`peak heap ${mb(short)} for 42 pages but ${mb(long)} for 168, about ${((long - short) / 126 / 1000).toFixed(0)} kB more per page: memory grows with the length of the crawl`,
	);
});
