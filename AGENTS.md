# ha-teamtracker-scoreboard-card

TypeScript + Rollup → `dist/card.js` | Vitest | Biome + Prettier | HACS plugin

## Map

- `src/index.ts`: the card element and the bundle's entry point.
- `scripts/`: demo recording, mutation report and release helpers.
- `docs/sensors/`: example TeamTracker sensor configs per league.

## Conventions

Treat data from outside as untrusted: values from the card config and from Home Assistant
(`hass.states[...]`, entity attributes) are typed as possibly missing, and the config is validated
once, where it enters the card. Everything after that point trusts the validated result.

Cover every user-settable option with tests for its missing, wrong and empty value. Internal tables
and derived arrays need no such tests.

Keep index reads honest: `noUncheckedIndexedAccess` is on, so type fixed tables as tuples or iterate
instead of indexing.

<important if="you are adding, renaming, or changing a section/card config option, or about to report a task/slice complete">
Update the config tables in `README.md` (Section/Layout/Colors, whichever the option belongs to) in
the same slice — they're the only place config options are documented, and they drift silently
otherwise. This was missed once already (the `section.entities` option landed without a README
update until asked for separately).
</important>

## Tests

- `test/unit/` mirrors `src/`: one file per source file (`index.*.test.ts` for the element), run
  in-process, may reach into private fields.
- `test/integration/` drives the card only through the element: `createElement`, `setConfig`,
  `hass`, attach/detach, `getCardSize`, `getStubConfig`, and assertions on `shadowRoot`. No private
  fields, no imports from `src/` other than `index`.
- `test/toolkit/` holds the shared fixtures and helpers.
- Moving the `index.*` unit tests to `test/integration/`, through the DOM, is still to do.

## Cautions

<important if="you need to record or regenerate docs/demo.gif">
Run `mise run demo` (builds first, then runs `scripts/demo/record-demo.mjs`). Needs ffmpeg on PATH
and `npx playwright install chromium` once. In a sandboxed shell, declare network access to
`a.espncdn.com` (the team-logo CDN the demo harness loads from), or the recording shows
broken-image icons instead of logos. No proxy setup is needed; the script handles it.
</important>

<important if="you are reviewing or changing how `section.limit`, sorting, or dedup interact">
`limit` intentionally takes the first N rows of the single chronological (optionally live-first)
order — NOT the N games nearest to now (`src/section-rows.ts`). This was a deliberate decision (the
old nearest-to-now `byDistance` pass was removed on purpose); do not flag it as a bug or
reintroduce it.
</important>

## Setup

Once per clone: `mise install`, then `mise run setup`.
