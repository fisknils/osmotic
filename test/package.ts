// Runs against the build in dist/, the only place the two entry points can be checked together
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

interface Built {
	Osmotic: {
		get(url: string): { opts: { userAgent: string } };
		new (): {
			loadPage(html: string, url: string): { document: { querySelector(s: string): { textContent: string } } };
		};
	};
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

test('require and import of the build share one Osmotic class', async () => {
	const cjs: { Osmotic: unknown } = require('../dist/index.cjs');
	const esm: { Osmotic: unknown } = await import('../dist/index.mjs');
	assert.equal(typeof cjs.Osmotic, 'function');
	assert.equal(esm.Osmotic, cjs.Osmotic);
});

test('the build parses a page into a DOM document', () => {
	const { Osmotic }: Built = require('../dist/index.cjs');
	const page = new Osmotic().loadPage('<table><tr><td>Cell</td></tr></table>', 'https://example.com/');
	assert.equal(page.document.querySelector('table > tbody > tr > td').textContent, 'Cell');
});

test('the build defaults userAgent to osmotic/<version> (+<homepage>) from package.json', () => {
	const { Osmotic }: Built = require('../dist/index.cjs');
	assert.equal(
		Osmotic.get('http://localhost/').opts.userAgent,
		`osmotic/${pkg.version} (+${pkg.homepage.replace(/#.*$/, '')})`,
	);
});

test('cheerio, domhandler and jsdom are not dependencies; parse5, linkedom and css-select are', () => {
	const deps = Object.keys(pkg.dependencies ?? {});
	for (const name of ['cheerio', 'domhandler', 'jsdom']) assert.ok(!deps.includes(name), `${name} in dependencies`);
	for (const name of ['parse5', 'linkedom', 'css-select']) assert.ok(deps.includes(name), `${name} missing`);
});

test('every css-what in the lockfile is 8.1.0 or later', () => {
	const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
	const versions = Object.entries(lock.packages as Record<string, { version: string }>)
		.filter(([path]) => path.endsWith('node_modules/css-what'))
		.map(([, p]) => p.version);
	assert.ok(versions.length > 0, 'css-what is in the lockfile');
	for (const v of versions) {
		const [major, minor] = v.split('.').map(Number);
		assert.ok(major > 8 || (major === 8 && minor >= 1), `css-what ${v}`);
	}
});

test('engines.node is >=22.12.0', () => {
	assert.equal(pkg.engines?.node, '>=22.12.0');
});
