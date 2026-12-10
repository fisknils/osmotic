import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Osmotic } from '../src/index.cjs';
import { openSite, scrape } from './helpers/index.js';

test('loadPage() returns the page as a DOM document, positioned at its root', () => {
	const page = new Osmotic().loadPage('<p>Lamp</p><p>Charger</p>', 'https://example.com/shop');
	assert.deepEqual(Object.keys(page).sort(), ['base', 'document', 'node', 'url']);
	assert.equal(page.document.nodeType, 9, 'a Document node');
	assert.equal(page.node, page.document, 'node is the document root');
	assert.deepEqual(
		[...page.document.querySelectorAll('p')].map((p) => p.textContent),
		['Lamp', 'Charger'],
	);
	assert.equal(page.url, 'https://example.com/shop');
	assert.equal(page.base, 'https://example.com/shop');
	assert.equal('attached' in page, false, 'no attached key, so spreading it keeps the current one');
});

test("steps after a loadPage() page use the selector extras and the chain's pseudos", async (t) => {
	const site = await openSite(t, { '/': '<h1>Home</h1>' });
	const chain: Osmotic = Osmotic.get(site.url('/'))
		.config({ pseudos: { sale: '.badge-sale' } })
		.use((ctx, next) =>
			next({
				...ctx,
				...chain.loadPage(
					'<p>Lamp</p><p class="badge-sale">Charger</p><table><tr><td>Price</td><td>99</td></tr></table>',
					ctx.url!,
				),
			}),
		)
		.set({ lamp: 'p:contains("Lamp")', price: 'td:text-is("Price") + td', sale: 'p:sale', second: 'p[2]' });
	const { rows } = await scrape(chain);
	assert.deepEqual(rows, [{ lamp: 'Lamp', price: '99', sale: 'Charger', second: 'Charger' }]);
});

test('loadPage() takes the base from <base href>', () => {
	const page = new Osmotic().loadPage('<base href="/blog/"><a href="post">Post</a>', 'https://example.com/a/b');
	assert.equal(page.base, 'https://example.com/blog/');
});

test('loadPage() fires no page event and leaves maxPages and stats.pages alone', async (t) => {
	const site = await openSite(t, { '/': '<h1>Home</h1>', '/a': '<h1>A</h1>' });
	const chain = Osmotic.get(site.url('/'));
	chain
		.use((ctx, next) => {
			for (let i = 0; i < 3; i++) chain.loadPage('<h1>Loaded</h1>', site.url(`/loaded-${i}`));
			return next(ctx);
		})
		.get('/a')
		.set({ h: 'h1' })
		.config({ maxPages: 2 });
	const { rows, page, skip, end } = await scrape(chain);
	assert.deepEqual(rows, [{ h: 'A' }]);
	assert.equal(page.length, 2);
	assert.deepEqual(skip, []);
	assert.equal(end?.stats.pages, 2);
});
