import type { Pseudos } from '../types/options.js';

// Strip surrounding quotes if the selector engine left them in
const unquote = (v: string | null | undefined): string => String(v ?? '').replace(/^(['"])(.*)\1$/, '$2');

// The text pseudo-classes osmotic adds to every page
export const builtinPseudos: Pseudos = {
	// Exact trimmed text: span:text-is("Sockel")
	// (Not ":text", which css-select reserves for jQuery's input[type=text])
	'text-is': (el, value) => (el.textContent ?? '').trim() === unquote(value),
	// Regex on trimmed text: span:text-match("^[0-9]+ W$")  (use [0-9], not \d)
	'text-match': (el, value) => new RegExp(unquote(value)).test((el.textContent ?? '').trim()),
};
