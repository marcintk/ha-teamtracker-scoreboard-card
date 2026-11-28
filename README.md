# TeamTracker Scoreboard Card

[![TeamTracker Scoreboard Card][demo-img]][repo]

Home Assistant custom Lovelace card displaying live scores, pre-game odds, win probability, TV
network, and series info — one row per game.

[![hacs_badge][hacs-shield]][hacs] [![GitHub Release][releases-shield]][releases]
[![License][license-shield]][license] [![Downloads][downloads-shield]][releases]
[![Issues][issues-shield]][issues] [![PRs][prs-shield]][prs]
[![Last Commit][last-commit-shield]][commits]

[![Build and Test][ci-shield]][ci] [![Coverage][coverage-shield]][ci]
[![CodeQL][codeql-shield]][codeql] [![OpenSSF][scorecard-shield]][scorecard]
[![Socket.dev][socket-shield]][socket]

Bug or feature request? [Open an issue][new-issue]. Idea, question, or setup to share? [Start a
discussion][discussions].

## Requirements

Requires [ha-teamtracker](https://github.com/vasqued2/ha-teamtracker) (HACS Integration) — it
provides the `sensor.<sport>_<team>` entities this card reads.

To help with setup, [`docs/sensors/`][sensors] has example sensor definitions for several leagues
(NBA, NHL, NFL, Premier League, La Liga, Serie A) you can use as a starting point for your own —
each file loads a full league roster, so treat it as something to copy teams from and trim, not a
config to drop in wholesale (see the warning in that folder's README).

## Installation

### Via HACS (recommended)

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=marcintk&repository=ha-teamtracker-scoreboard-card&category=plugin)

Click the badge to open this card in your own HACS, or find it manually: HACS → Frontend → search
**TeamTracker Scoreboard Card**. Then Install, reload your browser, and add the card to your
dashboard (see Configuration below).

### Manual

Drop `card.js` from the
[latest release](https://github.com/marcintk/ha-teamtracker-scoreboard-card/releases/latest) into
`<config>/www/ha-teamtracker-scoreboard-card/`, then register
`/local/ha-teamtracker-scoreboard-card/card.js` as a **JavaScript Module** under Settings →
Dashboards → Resources.

## Usage

Add a **Manual card** to your dashboard and paste:

```yaml
type: custom:ha-teamtracker-scoreboard-card
sections:
  - name: NBA Scoreboard
    prefix: sensor.nba_
  - name: NHL Scoreboard
    prefix: sensor.nhl_
```

By default every section is shown at once, one below the other (a **stack**).

### Rotating sections

To make some sections take turns instead, give them the same `group` number. Sections that share a
`group` appear in one spot, one at a time, switching every `slide_sec` seconds (default `45`).
Sections without a `group` stay on screen all the time.

**Example 1 — one section always shown, two take turns**

```yaml
type: custom:ha-teamtracker-scoreboard-card
sections:
  - name: My Teams # no group → always shown
    entities:
      - sensor.nba_lal
      - sensor.epl_ars
  - name: NBA Scoreboard
    prefix: sensor.nba_
    group: 1 # NBA and NHL share group 1 →
  - name: NHL Scoreboard
    prefix: sensor.nhl_
    group: 1 # → they alternate in one spot below My Teams
```

The card shows `My Teams` plus either NBA or NHL, switching every 45 seconds.

**Example 2 — two independent rotating spots**

```yaml
type: custom:ha-teamtracker-scoreboard-card
slide_sec: 30
sections:
  - name: NBA Scoreboard
    prefix: sensor.nba_
    group: 1
  - name: NHL Scoreboard
    prefix: sensor.nhl_
    group: 1
  - name: Premier League
    prefix: sensor.epl_
    group: 2
  - name: La Liga
    prefix: sensor.liga_
    group: 2
```

The top spot alternates NBA / NHL and the bottom spot alternates Premier League / La Liga, both
every 30 seconds.

A `group` used by only one section never rotates. While anything rotates, the card adds `‹` /
stop-resume / `›` header controls.

## Display

A section renders one row per game, oldest to newest (games with no date go last); the two sensors
for a game are merged into one row. Set `live_first: true` to pin live games above the rest.

## Configuration

### Card

| Option             | Type    | Default  | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------ | ------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sections`         | list    | required | One entry per league — see [Section](#section)                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `tv_badge`         | number  | `4`      | Characters shown in the TV-network badge before the `>` overflow marker; `0` hides the badge                                                                                                                                                                                                                                                                                                                                                                                            |
| `slide_sec`        | number  | `45`     | Seconds each section stays up. Rotation turns on when two or more sections share a `group` number (see [Section](#section)) and adds `‹` / stop-resume / `›` header controls. The first section's header always carries `○` (pre) / `●` (live) / `✓` (post) / `★` (special teams only; the section's `special_teams`) buttons that show only `IN` / `PRE` / `POST` / special-team games in every section; the four buttons are mutually exclusive (click the active one again to clear) |
| `show_buttons`     | boolean | `true`   | Show the filter and slide-control buttons in the header. `false` hides every button; with `prefers-reduced-motion` on, rotation then stays on the first section since it can't be resumed                                                                                                                                                                                                                                                                                               |
| `name_format`      | string  | `name`   | Team label: `name` (Seahawks), `long_name` (Seattle Seahawks) or `abbr` (SEA); falls back to `name` if missing. Long names may truncate — widen `layout.team_width`                                                                                                                                                                                                                                                                                                                     |
| `live_first`       | boolean | `false`  | Pin live (`IN`) games above the rest of each section; otherwise every row is ordered oldest to newest                                                                                                                                                                                                                                                                                                                                                                                   |
| `highlight_winner` | boolean | `true`   | Colour the leading (`IN`) / winning (`POST`) team's name (`colors.name_leading` / `colors.name_winner`); `false` leaves both names plain                                                                                                                                                                                                                                                                                                                                                |
| `layout`           | map     | —        | Size / spacing / text-scale knobs — see [Layout](#layout)                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `colors`           | map     | —        | Team colour overrides — see [Colors](#colors)                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `debug`            | boolean | `false`  | Pin a live-refresh overlay — **events** / **filtered** / **rendered** counters over 1m–3h windows, every 1s                                                                                                                                                                                                                                                                                                                                                                             |
| `show_version`     | boolean | `false`  | Show the card version badge, centred at the top                                                                                                                                                                                                                                                                                                                                                                                                                                         |

### Refresh

The card re-renders when a tracked sensor's state changes.

| Option          | Type   | Default | Description                                                                    |
| --------------- | ------ | ------- | ------------------------------------------------------------------------------ |
| `lazy_refresh`  | number | `5`     | Throttle delay (seconds) before rendering after an event; `0` = render at once |
| `fixed_refresh` | number | `60`    | Re-render every N seconds regardless of events; `0` = disabled                 |

### Section

| Field                   | Type    | Default   | Description                                                                                                                                                                                                                     |
| ----------------------- | ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `section.name`          | string  | required  | Header label shown above the section                                                                                                                                                                                            |
| `section.prefix`        | string  | optional* | Entity ID prefix, e.g. `sensor.nba_`                                                                                                                                                                                            |
| `section.entities`      | list    | optional* | Explicit list of entity IDs, included in addition to any `prefix` match — for entities renamed away from a shared prefix, or cherry-picked from elsewhere                                                                       |
| `section.group`         | number  | —         | Sections sharing a number take turns in one spot, one at a time, every `slide_sec`; each number rotates independently. A section without `group` is always shown (the default). A number used by a single section never rotates |
| `section.preserved`     | number  | `0`       | Always reserve space for at least this many rows, even with fewer games (blank space fills the gap) — e.g. `limit: 5`, `preserved: 5` keeps a section the same height                                                           |
| `section.limit`         | number  | `10`      | Max rows to show — takes the first N rows of the display order                                                                                                                                                                  |
| `section.score_blink`   | boolean | `true`    | Blink the previous score once after a goal/basket, then reveal the new one; `false` (or a legacy `0`) turns it off; any other value counts as `true`                                                                            |
| `section.special_teams` | list    | `[]`      | Teams to highlight — either the full entity ID or the part after `prefix`, e.g. `bos` for `sensor.nba_bos`. Matched teams get their name colored `colors.name_special`                                                          |

\* `prefix` and `entities` combine (a section's entities are the union of both); a section with
neither set matches every tracked entity. An entity matching more than one section (e.g. a league
prefix and a hand-picked "My teams" list) is shown in **every** matching section, not just the
first.

### Layout

```yaml
type: custom:ha-teamtracker-scoreboard-card
layout:
  height: 600px
  row_height: 34px
  logo_width: 40px
  score_width: 42px
  team_width: 130px
  row_padding: 8px
  font_scale: 1.15
sections:
  - ...
```

| Key                  | Type   | Default | CSS property                    | Controls                                                                       |
| -------------------- | ------ | ------- | ------------------------------- | ------------------------------------------------------------------------------ |
| `layout.height`      | string | auto    | — (plain `height` on `ha-card`) | Outer card height (any CSS length); omit to fit content                        |
| `layout.row_height`  | string | `28px`  | `--ttsc-row-height`             | `.game-row` height, the logo / score / colon cell heights, the logo image      |
| `layout.logo_width`  | string | `30px`  | `--ttsc-logo-width`             | Logo cell width and the logo image width (aspect ratio preserved)              |
| `layout.score_width` | string | `34px`  | `--ttsc-score-width`            | Score cell width — widen for 3-digit totals                                    |
| `layout.colon_width` | string | `9px`   | `--ttsc-colon-width`            | Centre colon cell width                                                        |
| `layout.team_width`  | string | `99px`  | `--ttsc-team-width`             | Team-name column width; one CSS length applied to both sides                   |
| `layout.row_padding` | string | `5px`   | `--ttsc-row-padding`            | Padding above **and** below every game row (divider sits centred in the space) |
| `layout.font_scale`  | number | `1`     | `--ttsc-font-scale`             | Uniform multiplier over every text size; raise `layout.row_height` too         |

### Colors

```yaml
type: custom:ha-teamtracker-scoreboard-card
colors:
  header: "#2196F3"
  live: indianred
  name_default: gray
  name_special: "#2196F3"
  name_leading: var(--primary-text-color)
  name_winner: var(--primary-text-color)
  score_leading: brown
  score_winner: orange
  score_loser: darkgray
sections:
  - ...
```

| Key                    | Default                        | CSS property                 | Applies to                                                                  |
| ---------------------- | ------------------------------ | ---------------------------- | --------------------------------------------------------------------------- |
| `colors.header`        | `#2196F3` (Material Blue)      | `--ttsc-header-color`        | Section header label                                                        |
| `colors.live`          | `indianred`                    | `--ttsc-live-color`          | IN game clock text and TV badge background                                  |
| `colors.name_default`  | `#777` (grey)                  | `--ttsc-name-default-color`  | Both team names, and the record under each name, when not leading/winning   |
| `colors.name_special`  | `#2196F3` (Material Blue)      | `--ttsc-name-special-color`  | A `section.special_teams` entry's name, whether it's leading/winning or not |
| `colors.name_leading`  | theme's `--primary-text-color` | `--ttsc-name-leading-color`  | IN leading team's name (with `highlight_winner`)                            |
| `colors.name_winner`   | theme's `--primary-text-color` | `--ttsc-name-winner-color`   | POST winning team's name (with `highlight_winner`)                          |
| `colors.score_leading` | `brown`                        | `--ttsc-score-leading-color` | IN leading team's score                                                     |
| `colors.score_winner`  | `orange`                       | `--ttsc-score-winner-color`  | POST winner score and final clock                                           |
| `colors.score_loser`   | `darkgray`                     | `--ttsc-score-loser-color`   | POST loser score                                                            |

<!-- Reference links -->

[ci]:
  https://github.com/marcintk/ha-teamtracker-scoreboard-card/actions/workflows/card-build-and-test.yml
[ci-shield]:
  https://img.shields.io/github/actions/workflow/status/marcintk/ha-teamtracker-scoreboard-card/card-build-and-test.yml?branch=main&label=Build%20and%20Test
[codeql]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/security/code-scanning
[codeql-shield]:
  https://img.shields.io/github/actions/workflow/status/marcintk/ha-teamtracker-scoreboard-card/codeql-analysis.yml?branch=main&label=CodeQL
[commits]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/commits/main
[coverage-shield]: https://img.shields.io/badge/coverage-100%25-brightgreen
[demo-img]:
  https://raw.githubusercontent.com/marcintk/ha-teamtracker-scoreboard-card/main/docs/demo.gif
[discussions]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/discussions
[downloads-shield]:
  https://img.shields.io/github/downloads/marcintk/ha-teamtracker-scoreboard-card/latest/card.js?label=downloads
[hacs]: https://hacs.xyz
[hacs-shield]: https://img.shields.io/badge/HACS-Default-41BDF5.svg
[issues]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/issues
[issues-shield]: https://img.shields.io/github/issues/marcintk/ha-teamtracker-scoreboard-card
[last-commit-shield]:
  https://img.shields.io/github/last-commit/marcintk/ha-teamtracker-scoreboard-card
[license]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/blob/main/LICENSE
[license-shield]: https://img.shields.io/github/license/marcintk/ha-teamtracker-scoreboard-card.svg
[new-issue]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/issues/new
[prs]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/pulls
[prs-shield]: https://img.shields.io/github/issues-pr/marcintk/ha-teamtracker-scoreboard-card
[releases]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/releases
[releases-shield]: https://img.shields.io/github/release/marcintk/ha-teamtracker-scoreboard-card.svg
[repo]: https://github.com/marcintk/ha-teamtracker-scoreboard-card
[scorecard]:
  https://securityscorecards.dev/viewer/?uri=github.com/marcintk/ha-teamtracker-scoreboard-card
[scorecard-shield]:
  https://img.shields.io/ossf-scorecard/github.com/marcintk/ha-teamtracker-scoreboard-card?label=OpenSSF&style=flat
[sensors]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/tree/main/docs/sensors
[socket]: https://github.com/marcintk/ha-teamtracker-scoreboard-card/blob/main/socket.yml
[socket-shield]: https://img.shields.io/badge/Socket.dev-Firewall%20%2B%20Scanning-fb3387.svg
