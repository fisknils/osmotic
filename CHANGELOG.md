# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/).

## [4.1.0] - 2026-12-10

### Added

- `timeout` option, globally and per slot: the most milliseconds a page request may
  take, from sending it until its body is read, fetch middleware included. A request that
  runs out of time is aborted, frees its slot and fails with a `TimeoutError`. The
  default, `0`, keeps the current behavior of no limit of osmotic's own.
- `req.signal` in fetch middleware: an `AbortSignal` that aborts at the timeout, for
  middleware to pass on to requests it makes itself.

## [4.0.0] - 2026-12-10

### Changed

- **Breaking:** pages are standard DOM documents instead of cheerio instances. HTML is
  parsed with parse5, which follows the HTML standard as browsers do, into linkedom
  nodes, and osmotic's selectors run on css-select 7. See
  [Upgrading from 3.x](README.md#upgrading-from-3x) in the README.
  - `ctx.# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/).

is replaced by `ctx.document`; `ctx.node` is a DOM `Element` or the `Document`.

- `filter()` functions get `(node, data, document)` instead of `($, node, data)`.
- `loadPage()` returns `{ document, node, url, base }`.
- Functions in the `pseudos` option get DOM elements.
- `PageNode` is `Element | Document`, and `Pseudos` is its own type instead of
  cheerio's; the declarations reference TypeScript's `dom` library.
- cheerio's jQuery extras (`:first`, `:last`, `:eq()`, `:even`, `:odd`, `:gt()`,
  `:lt()`) are gone; osmotic's selector extras, `:contains()` and `:has()` work as before.
- Elements inside `<template>` are no longer matched, as in browsers.
- **Breaking:** requires Node.js 22.12 or later (`engines` is set), since css-select 7 and
  parse5 8 are ES modules loaded from the CommonJS build.
- Parsing takes longer and each open page uses more memory than with cheerio, most on
  large pages (about 4x the parse time for a 1 MB page). Memory for open pages stays at
  its peak after they are released, sized to the most nodes open at once.

### Removed

- The cheerio and domhandler dependencies, and with them the css-what versions with
  moderate advisories (GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff).

## [3.3.3] - 2026-12-10

### Changed

- The default `userAgent` links to osmotic's homepage, following the `Name/version (+URL)`
  convention: `osmotic/3.3.3 (+https://github.com/fisknils/osmotic)`. Site owners can see
  what is crawling them; robots.txt groups for `osmotic` still apply.

## [3.3.2] - 2026-12-10

### Fixed

- The default `userAgent` carries osmotic's version, such as `osmotic/3.3.2`, instead of
  the outdated `osmotic/0.1`. robots.txt rules for `osmotic` still match, since the
  version isn't part of the matching.

## [3.3.1] - 2026-11-14

### Changed

- Updated undici to 8.12.4.

## [3.3.0] - 2026-11-14

### Added

- The summary that `run()` logs gives how long the run took and the average load time
  of a page, for example `Done. Fetched 3 page(s) in 1.5 s, 500 ms per page on average.`
  The average is the mean of the `page` events' `ms`.

## [3.2.0] - 2026-10-22

### Added

- Fetch middleware can keep something open for the page it loads, such as a browser
  page, and close it once the chain is done with the page
  ([#4](https://github.com/fisknils/osmotic/issues/4)):
  - `req.attach(key, value)` passes a value to the steps on the page, which read it
    from the new `ctx.attached`. `get()`, `follow()` and `recurse()` drop it with the
    rest of the page.
  - `req.onRelease(fn)` calls `fn` once no step is still working on the page, or right
    away if the page is skipped or fails. Built-in steps let go of a page as soon as
    they have passed it on, so a `recurse()` crawl keeps only the pages it is working
    on open. A custom step holds the page until its promise settles. All callbacks
    have settled before exporters close and `end` handlers run. Pages without
    callbacks aren't tracked, so chains that don't use it are unaffected.
- `loadPage(html, url)` parses HTML the way fetched pages are parsed, with the selector
  extras, the `pseudos` option and `<base href>`, so a command can continue on HTML
  that changed after the page loaded.
- `inSlot(fn, { slot, url, priority })` runs `fn` inside a request slot, with the same
  limits and delays as a page load, so requests a command makes, such as a click in a
  browser page, keep to `concurrency`, `slots`, `delay` and `Crawl-delay`.
- The `InSlotOptions` type.

### Changed

- Pages returned by `fetchPage()` now have an `attached` key, `{}` when no middleware
  attached anything.

## [3.1.1] - 2026-10-22

### Fixed

- A command registered with `Osmotic.command()` or a plugin under the name of one of
  the chain's internal fields, such as `steps`, `state` or `events`, registered without
  an error but couldn't be called. These names work as commands now. The internal
  fields, which were never part of the API, are no longer reachable as properties, so
  JavaScript code that read `chain.steps` and the like gets `undefined` now.
- A command named `opts` now throws "already exists" when it's registered, like a
  command named after a method. Before, it registered but couldn't be called.

## [3.1.0] - 2026-10-21

### Added

- List specs `["selector", { key: spec }]` extract one object per match, each spec
  resolved relative to it. Several of them in one `.set()` capture several groups of
  repeated items, such as offers and specifications, from one page into one row.
  The list's selector takes the [selector extras](README.md#selector-extras), but no
  `@attr`.

## [3.0.0] - 2026-10-21

### Breaking changes

- `.csv()` is removed. CSV export moved to the
  [`osmotic-plugin-csv`](https://www.npmjs.com/package/osmotic-plugin-csv) plugin and
  is used through the new `.export()` command, with the same options.
- The `CsvOptions` type is no longer exported; it comes with the plugin.
- `run()` now fails when an exporter fails to close.

To migrate, install `osmotic-plugin-csv`, load it, and replace `.csv(path, options)`
with `.export('csv', path, options)`:

```js
Osmotic.plugins([require('osmotic-plugin-csv')]);

Osmotic.get(url) /* ... */
	.export('csv', 'out.csv', { delimiter: ',' })
	.run();
```

### Added

- `.export(type, file, options?)` writes each row to a file in the format of an export
  type. Export types come from plugins, so a plugin can provide a format under any
  type name, independent of the file extension.
- `Osmotic.exporter(type, factory)` registers an export type.
- Plugins can add export types through a new `exporters` field.
- Exported types `Exporter`, `ExporterFactory`, `ExportTypes` and `ExportOptions`.
  Plugins declare their types' options by merging into `ExportTypes`.

### Changed

- `stats.rows` in the `end` event maps each export file to its row count.

### Fixed

- `Osmotic.plugins()` rejects a plugin whose `commands` is an array. Before, `[fn]` registered a command named `0`.

## [2.1.0] - 2026-10-21

### Added

- `Osmotic.plugins(list)` loads plugins: npm packages that add commands and fetch
  middleware. A plugin is an object `{ name, commands?, fetch? }`, or a function that
  returns one. See [Plugins](README.md#plugins) for the format and publishing
  conventions.
- Exported types `OsmoticPlugin` and `PluginInput`.
- `examples/plugin.js`.

## [2.0.1] - 2026-10-21

### Fixed

- Installing no longer triggers npm's `allow-scripts` warning. The build moved from the
  `prepare` script to `prepublishOnly`, so the package has no install scripts. Run
  `npm run build` after cloning the repository.

## [2.0.0] - 2026-10-21

The package is renamed from `@fisknils/osmo` to `osmotic`.

### Breaking changes

- Install `osmotic` instead of `@fisknils/osmo`.
- The `Osmo` class is renamed to `Osmotic`, and the `OsmoOptions` type to `OsmoticOptions`.
- The default `userAgent` is now `osmotic/0.1` instead of `osmo/0.1`.
- TypeScript command declarations augment `declare module 'osmotic'` with `interface Osmotic`.

To migrate, update the install and imports:

```js
// Before
const { Osmo } = require('@fisknils/osmo');
// After
const { Osmotic } = require('osmotic');
```

### Added

- Run events through `.on(event, handler)` and `.off(event, handler)`: `start`, `page`,
  `skip`, `error` and `end`. The `end` payload includes run stats: pages fetched, URLs
  skipped by `robots.txt` and rows written per CSV file.
- Fetch middleware can carry `onStart` and `onEnd` hooks, which `useFetch()` registers
  as `start` and `end` handlers.
- Exported types `OsmoticEvents`, `OsmoticEvent`, `Handler`, `RunStats` and `SkipReason`.
- TSDoc comments on the public API, shown in editors on hover.

### Changed

- Registering an `error` handler replaces the default console output for failed requests.

### Fixed

- A page whose `Response` has no URL, such as one built by fetch middleware, now uses
  the requested URL instead of an empty one.
- Calling `fetchPage()` after `run()` has finished now throws instead of reusing the
  previous run's state.

## [1.0.3] - 2026-10-20

Last release as `@fisknils/osmo`.

[4.0.0]: https://www.npmjs.com/package/osmotic/v/4.0.0
[3.3.3]: https://www.npmjs.com/package/osmotic/v/3.3.3
[3.3.2]: https://www.npmjs.com/package/osmotic/v/3.3.2
[3.3.1]: https://www.npmjs.com/package/osmotic/v/3.3.1
[3.3.0]: https://www.npmjs.com/package/osmotic/v/3.3.0
[3.2.0]: https://www.npmjs.com/package/osmotic/v/3.2.0
[3.1.1]: https://www.npmjs.com/package/osmotic/v/3.1.1
[3.1.0]: https://www.npmjs.com/package/osmotic/v/3.1.0
[3.0.0]: https://www.npmjs.com/package/osmotic/v/3.0.0
[2.1.0]: https://www.npmjs.com/package/osmotic/v/2.1.0
[2.0.1]: https://www.npmjs.com/package/osmotic/v/2.0.1
[2.0.0]: https://www.npmjs.com/package/osmotic/v/2.0.0
[1.0.3]: https://www.npmjs.com/package/@fisknils/osmo/v/1.0.3
