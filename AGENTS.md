# ha-teamtracker-scoreboard-card

TypeScript + Rollup → `dist/card.js` | Vitest | Biome + Prettier | HACS plugin

## Commands

```bash
mise install           # provision node 24 (mise.toml)
mise run setup         # npm install + enable git hooks, once per clone
mise run build         # bundle src/ → dist/card.js
mise run build-prod    # minified build (VERSION env var stamps the bundle)
mise run dev           # rollup watch mode
mise run test          # run tests
mise run coverage      # run with coverage (must stay at 100%)
mise run typecheck     # tsc --noEmit
mise run fix           # biome lint + format (src/ and test/, auto-fix)
mise run format-md     # prettier for markdown files
mise run lint          # typecheck + biome check + prettier check (no auto-fix)
mise run check         # everything CI runs: lint + coverage
```

Each mise task wraps the matching `npm run` script; `mise tasks ls` lists them.

<important if="you are writing or modifying tests, or about to report a task/slice complete">
Run `mise run coverage` (not bare `mise run test`) before considering work or a slice done — only the
`--coverage` flag enforces the 100% thresholds configured in `vitest.config.mjs`. `mise run test` runs
the same suite without checking those thresholds, so a slice can look green under `mise run test` while
still failing CI's `test:coverage` gate. 
</important>

<important if="you are adding, renaming, or changing a section/card config option, or about to report a task/slice complete">
Update the config tables in `README.md` (Section/Layout/Colors, whichever the option belongs to) in
the same slice — they're the only place config options are documented, and they drift silently
otherwise. This was missed once already (the `section.entities` option landed without a README
update until asked for separately). 
 </important>

<important if="you need to record or regenerate docs/demo.gif">
Run `mise run demo` (builds first, so dist/card.js is current; wraps `npm run demo:record`) —
scripts/demo/record-demo.mjs. Needs ffmpeg on PATH and `npx playwright install chromium` once. In a
sandboxed shell, declare network access to `a.espncdn.com` (the team-logo CDN the demo harness loads
from) or the recording will show broken-image icons instead of logos. The script already forwards a
MITM'ing sandbox proxy to Chromium (which doesn't read HTTP_PROXY/HTTPS_PROXY itself, doesn't trust
the proxy's TLS-interception CA, and can lose the race to authenticate ~30 parallel logo requests
before any of them succeeds) — no extra setup needed beyond allowing the domain.
</important>

<important if="you are reviewing or changing how `section.limit`, sorting, or dedup interact">
`limit` intentionally takes the first N rows of the single chronological (optionally live-first)
order — NOT the N games nearest to now. This was a deliberate decision (the old nearest-to-now
`byDistance` pass was removed on purpose); do not flag it as a bug or reintroduce it.
</important>
