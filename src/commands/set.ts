import type { Osmotic } from '../core/Osmotic.js';
import type { CommandHost } from '../core/command-host.js';
import { letsGo, pageOf, selectorOf } from '../core/page.js';
import type { Step } from '../types/context.js';
import type { Spec } from '../types/specs.js';
import { pick } from '../utils/pick.js';

/**
 * Builds the step of {@link Osmotic.set}: extract `fields` relative to the current node
 * and merge them into `data`.
 *
 * Lets go of a page whose release is tracked when it returns.
 *
 * @param host - The instance the step is added to; its `resolveUrls` option is read when
 * the step runs.
 * @param fields - The specs to extract, by field name.
 * @returns The step.
 * @throws When the step runs before a page is loaded, or a spec is malformed or has an invalid
 * selector.
 */
export function setStep(host: CommandHost, fields: Record<string, Spec>): Step {
	return letsGo('return', (ctx, next) => {
		const { document, node, base } = pageOf(ctx);
		const resolveBase = host.opts.resolveUrls ? base : null;
		const select = selectorOf(document);
		const values = Object.fromEntries(
			Object.entries(fields).map(([key, spec]) => [key, pick(select, node, spec, resolveBase)]),
		);
		return next({ ...ctx, data: { ...ctx.data, ...values } });
	});
}
