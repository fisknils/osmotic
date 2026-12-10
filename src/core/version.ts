import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The package's own version. package.json is two levels up from both src/core and dist/core,
// and it is always published with the package.
export const VERSION: string = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8')).version;
