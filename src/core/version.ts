import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The package's own package.json, two levels up from both src/core and dist/core;
// it is always published with the package.
const pkg: { version: string; homepage: string } = JSON.parse(
	readFileSync(join(__dirname, '../../package.json'), 'utf8'),
);

export const VERSION = pkg.version;

// The homepage without its #fragment (package.json points it at #readme)
export const HOMEPAGE = pkg.homepage.replace(/#.*$/, '');

// The default User-Agent: product token for robots.txt, then a link for site owners
export const DEFAULT_USER_AGENT = `osmotic/${VERSION} (+${HOMEPAGE})`;
