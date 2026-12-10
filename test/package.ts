// Runs against the build in dist/, the only place the two entry points can be checked together
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

interface Built {
	Osmotic: { get(url: string): { opts: { userAgent: string } } };
}

test('require and import of the build share one Osmotic class', async () => {
	const cjs: { Osmotic: unknown } = require('../dist/index.cjs');
	const esm: { Osmotic: unknown } = await import('../dist/index.mjs');
	assert.equal(typeof cjs.Osmotic, 'function');
	assert.equal(esm.Osmotic, cjs.Osmotic);
});

test('the build defaults userAgent to osmotic/<version> (+<homepage>) from package.json', () => {
	const { version, homepage } = JSON.parse(readFileSync('package.json', 'utf8'));
	const { Osmotic }: Built = require('../dist/index.cjs');
	assert.equal(
		Osmotic.get('http://localhost/').opts.userAgent,
		`osmotic/${version} (+${homepage.replace(/#.*$/, '')})`,
	);
});
