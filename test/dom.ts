import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Osmotic, type Context } from '../src/index.cjs';
import { openSite, scrape, shop } from './helpers/index.js';

test('after get(), ctx.document is the page as a DOM document and ctx.node is that document', async (t) => {
	const site = await openSite(t, shop);
	const seen: Context[] = [];
	await scrape(Osmotic.get(site.url('/product/desk-lamp')).use((ctx, next) => (seen.push(ctx), next(ctx))));
	const [ctx] = seen;
	assert.equal(ctx.document!.nodeType, 9, 'a Document node');
	assert.equal(ctx.node, ctx.document);
	assert.equal(ctx.document!.querySelector('h1')!.textContent, ' Desk lamp ');
	assert.equal(ctx.document!.title, 'Desk lamp | Gadget Shop');
});

test('after find(), ctx.node is a DOM element of that document', async (t) => {
	const site = await openSite(t, shop);
	const seen: [string | null, string | null | undefined, string | undefined, boolean][] = [];
	const chain = Osmotic.get(site.url('/category/lamps'))
		.find('li.product')
		.use((ctx, next) => {
			const el = ctx.node as Element;
			seen.push([
				el.getAttribute('data-sku'),
				el.querySelector('h2')?.textContent,
				el.closest('ul')?.localName,
				el.ownerDocument === ctx.document,
			]);
			return next(ctx);
		});
	await scrape(chain);
	assert.deepEqual(seen, [['DESK-LAMP', 'Desk lamp', 'ul', true]]);
});

test('ctx has no $ any more', async (t) => {
	const site = await openSite(t, shop);
	const keys: string[][] = [];
	await scrape(Osmotic.get(site.url('/')).use((ctx, next) => (keys.push(Object.keys(ctx).sort()), next(ctx))));
	assert.equal(keys.length, 1);
	assert.ok(!keys[0].includes('$'), `ctx keys: ${keys[0].join(', ')}`);
	assert.ok(keys[0].includes('document'), `ctx keys: ${keys[0].join(', ')}`);
});
