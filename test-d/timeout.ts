import { Osmotic, type FetchMiddleware, type OsmoticOptions, type SlotConfig } from '../src/index.cjs';

Osmotic.get('https://example.com/').config({ timeout: 30_000 });
Osmotic.get('https://example.com/').config({ timeout: 0, slots: [{ timeout: 5000 }, {}] });
// @ts-expect-error: milliseconds, not a string
Osmotic.get('https://example.com/').config({ timeout: '30s' });

const timeout: number = ({} as OsmoticOptions).timeout;
const slotTimeout: number | undefined = ({} as SlotConfig).timeout;
void [timeout, slotTimeout];

const mw: FetchMiddleware = (req, next) => {
	const signal: AbortSignal | undefined = req.signal;
	return signal ? fetch(req.url, { signal }) : next(req);
};
void mw;
