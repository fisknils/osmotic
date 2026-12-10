import type { Osmotic } from '../core/Osmotic.js';
import { letsGo, pageOf, selectorOf } from '../core/page.js';
import type { FilterTest } from '../types/commands.js';
import type { Step } from '../types/context.js';
import { normalizeSelector } from '../utils/normalize-selector.js';

/**
 * Builds the step of {@link Osmotic.filter}: continue only if `test` passes.
 *
 * Lets go of a page whose release is tracked when it continues, or when it settles without continuing.
 *
 * @param test - A selector that must match inside the current node, or a function that gets
 * the current node, the data and the document, and must return or resolve to a truthy value.
 * @returns The step.
 * @throws When the step runs before a page is loaded, with an invalid selector, or with
 * what a test function throws or rejects with.
 */
export function filterStep(test: FilterTest): Step {
	return letsGo('next', (ctx, next) => {
		const { document, node } = pageOf(ctx);
		if (typeof test !== 'function') {
			return selectorOf(document).one(normalizeSelector(test), node) ? next(ctx) : Promise.resolve();
		}
		return Promise.resolve(test(node, ctx.data, document)).then((ok) => (ok ? next(ctx) : undefined));
	});
}
