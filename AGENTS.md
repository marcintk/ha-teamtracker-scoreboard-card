# ha-teamtracker-scoreboard-card

TypeScript + Rollup → `dist/card.js` | Vitest | Biome + Prettier | HACS plugin

## Commands

```bash
mise install           # provision node 24 (mise.toml)
mise run setup         # npm install + enable git hooks, once per clone

mise run build         # bundle src/ → dist/card.js
mise run build-prod    # minified build (VERSION env var stamps the bundle)
mise run dev           # rollup watch mode
mise run demo          # regenerate docs/demo.gif (builds first; needs ffmpeg + playwright chromium)

# read-only checks
mise run test          # run tests
mise run coverage      # run tests with the 100% coverage gate
mise run typecheck     # tsc --noEmit
mise run lint          # typecheck + biome check + prettier check
mise run check         # everything CI runs: lint + coverage

# these rewrite files
mise run fix           # biome lint + format (src/ and test/)
mise run format-md     # prettier for markdown files
```

Each mise task wraps the matching `npm run` script; `mise tasks ls` lists them. CI and releases call
mise only: the build-and-test workflow runs `mise run ci` (build, lint, coverage), the release
workflow runs `release-validate-tag`, `release`, `release-sign` and `release-provenance`.
Dependencies install through `.github/actions/socket-firewall`.

Git hooks (`.githooks/`, enabled by `mise run setup`): `pre-commit` refuses commits on `main` and
runs `lint` when `src`, `test`, `*.md` or `package.json` is staged; `pre-push` runs `check`. Neither
fixes anything, so after a failed commit run `mise run fix` and `mise run format-md`, then re-stage.

<important if="you are writing or modifying tests, or about to report a task/slice complete">
Run `mise run coverage` before considering work or a slice done. `mise run test` runs the same suite
but does not enforce the 100% thresholds in `vitest.config.mjs`, so a slice can pass it and still
fail CI.
</important>

<important if="you are adding, renaming, or changing a section/card config option, or about to report a task/slice complete">
Update the config tables in `README.md` (Section/Layout/Colors, whichever the option belongs to) in
the same slice — they're the only place config options are documented, and they drift silently
otherwise. This was missed once already (the `section.entities` option landed without a README
update until asked for separately).
</important>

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
