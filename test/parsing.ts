import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Osmotic } from '../src/index.cjs';
import { openSite, scrape } from './helpers/index.js';

// Pages are parsed the way browsers parse them, so a selector copied from devtools matches.
// Each case is messy HTML that a browser repairs in a specific way.

const extract = async (t: Parameters<typeof openSite>[0], html: string, spec: string | string[]) => {
	const site = await openSite(t, { '/': html });
	const { rows } = await scrape(Osmotic.get(site.url('/')).set({ value: spec }));
	return rows[0].value;
};

test('a table row without <tbody> gets one', async (t) => {
	assert.equal(await extract(t, '<table><tr><td>Cell</td></tr></table>', 'table > tbody > tr > td'), 'Cell');
});

test('a page without <html>, <head> and <body> tags gets them', async (t) => {
	const html = '<title>Title</title><p>Text</p>';
	assert.equal(await extract(t, html, 'html > head > title'), 'Title');
	assert.equal(await extract(t, html, 'html > body > p'), 'Text');
});

test('misnested formatting tags are repaired', async (t) => {
	// <b>a<i>b</b>c</i> becomes <b>a<i>b</i></b><i>c</i>
	assert.deepEqual(await extract(t, '<p><b>a<i>b</b>c</i></p>', ['i']), ['b', 'c']);
});

test('text directly inside a <table> is moved in front of it', async (t) => {
	assert.equal(await extract(t, '<div><table>stray<tr><td>Cell</td></tr></table></div>', 'div'), 'strayCell');
	assert.equal(await extract(t, '<div><table>stray<tr><td>Cell</td></tr></table></div>', 'table'), 'Cell');
});

test('a <p> is closed by a block element', async (t) => {
	assert.deepEqual(await extract(t, '<p>One<div>Two</div>', ['p']), ['One']);
});

test('<template> content is not matched', async (t) => {
	assert.deepEqual(await extract(t, '<template><p>Hidden</p></template><p>Shown</p>', ['p']), ['Shown']);
});
