import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Osmotic, type FetchMiddleware } from '../src/index.cjs';
import { openSite, scrape } from './helpers/index.js';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// A fast page, one that answers late, and one that sends its body slowly
const pages = {
	'/fast': '<h1>fast</h1>',
	'/late': { body: '<h1>late</h1>', wait: 2000 },
	'/drip': { body: '<h1>dripping slowly</h1>', drip: 100 },
};

test('timeout fails a page whose headers come too late, and the run goes on', async (t) => {
	const site = await openSite(t, pages);
	const started = Date.now();
	const { page, error } = await scrape(Osmotic.get(site.url('/late')).get(site.url('/fast')).config({ timeout: 150 }));
	const ms = Date.now() - started;
	assert.deepEqual(
		error.map((e) => [e.url, (e.error as Error).name]),
		[[site.url('/late'), 'TimeoutError']],
	);
	assert.ok(ms < 1500, `the run took ${ms}ms, so it waited for the server`);
	assert.deepEqual(page, [], 'the chain stops at the page that timed out');

	const other = await scrape(Osmotic.get(site.url('/fast')).config({ timeout: 150 }));
	assert.equal(other.page.length, 1, 'pages within the timeout load');
});

test('timeout covers the body', async (t) => {
	const site = await openSite(t, pages);
	const started = Date.now();
	const { page, error } = await scrape(Osmotic.get(site.url('/drip')).config({ timeout: 300 }));
	assert.equal(page.length, 0);
	assert.equal((error[0]?.error as Error)?.name, 'TimeoutError');
	assert.ok(Date.now() - started < 1500, 'stopped before the body finished');
});

test('pages within the timeout load normally', async (t) => {
	const site = await openSite(t, { '/': { body: '<h1>ok</h1>', wait: 50 } });
	const { rows, error } = await scrape(Osmotic.get(site.url('/')).set({ h: 'h1' }).config({ timeout: 2000 }));
	assert.deepEqual(error, []);
	assert.deepEqual(rows, [{ h: 'ok' }]);
});

test("the slot's delay doesn't count toward the timeout", async (t) => {
	const site = await openSite(t, pages);
	const { page, error } = await scrape(Osmotic.get(site.url('/fast')).config({ delay: 400, timeout: 200 }));
	assert.deepEqual(error, []);
	assert.equal(page.length, 1);
});

test("a slot's timeout overrides the global one, 0 meaning no limit", async (t) => {
	const site = await openSite(t, { '/': { body: '<h1>ok</h1>', wait: 300 } });
	const strict = await scrape(Osmotic.get(site.url('/')).config({ slots: [{ timeout: 100 }] }));
	assert.equal((strict.error[0]?.error as Error)?.name, 'TimeoutError');

	const lenient = await scrape(Osmotic.get(site.url('/')).config({ timeout: 100, slots: [{ timeout: 0 }] }));
	assert.deepEqual(lenient.error, []);
	assert.equal(lenient.page.length, 1);
});

test('the default is 0, no limit', () => {
	assert.equal(Osmotic.get('http://127.0.0.1/').opts.timeout, 0);
});

test('fetch middleware gets the deadline as req.signal', async (t) => {
	const site = await openSite(t, pages);
	const signals: (AbortSignal | undefined)[] = [];
	const record: FetchMiddleware = (req, next) => {
		signals.push(req.signal);
		return next(req);
	};
	await scrape(Osmotic.get(site.url('/late')).useFetch(record).config({ timeout: 100 }));
	assert.equal(signals.length, 1);
	assert.ok(signals[0] instanceof AbortSignal);
	assert.equal(signals[0].aborted, true);
	assert.equal((signals[0].reason as Error).name, 'TimeoutError');

	signals.length = 0;
	await scrape(Osmotic.get(site.url('/fast')).useFetch(record));
	assert.deepEqual(signals, [undefined], 'no signal without a timeout');
});

test('middleware that ignores req.signal still times out, and its callbacks run once it settles', async (t) => {
	const site = await openSite(t, pages);
	let released = false;
	let releasedAtError: boolean | null = null;
	let erroredAfter = Infinity;
	const started = Date.now();
	const { error } = await scrape(
		Osmotic.get(site.url('/fast'))
			.useFetch(async (req) => {
				req.onRelease!(() => (released = true));
				await sleep(600); // Ignores req.signal
				return new Response('<h1>late</h1>', { headers: { 'content-type': 'text/html' } });
			})
			.on('error', () => {
				erroredAfter = Date.now() - started;
				releasedAtError = released;
			})
			.config({ timeout: 100 }),
	);
	assert.ok(erroredAfter < 500, `timed out after ${erroredAfter}ms, so it waited for the middleware`);
	assert.equal((error[0]?.error as Error)?.name, 'TimeoutError');
	assert.equal(releasedAtError, false, 'callbacks wait for the middleware that may still use them');
	assert.equal(released, true, 'callbacks ran once the middleware settled, before the run ended');
});
