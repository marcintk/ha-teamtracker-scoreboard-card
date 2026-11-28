# buttons

# buttons: slide-header state filter buttons

Task: for slide mode, add buttons to filter games by state.

## Summary

The slide-mode header gets three text buttons: Live, Pre and Post. Each shows only games in that
state (IN, PRE, POST). Clicking the active button again clears the filter. The filter applies to
every section, pinned ones included. section.limit is still applied last, so no section shows more
than limit rows.

## Changes

- src/section-rows.ts:115 — selectRows takes the filter and applies it before sort, dedup and limit.
- src/carousel.ts — holds the active filter (none by default), with a toggle that re-renders the
  card. controls() renders the three new buttons next to the existing three.
- src/index.ts:132, src/render.ts:99,135,158 — pass the filter through to every section.
- src/render.ts:97-123 — filter-specific empty message when the filter leaves a section empty.
- src/styles.ts:45-118 — styles for text buttons with an active state; adjust first/last-child
  rounding for two button groups.
- README.md — describe the buttons under the mode row. No new config option.

## Checklist

- [x] selectRows with the Live filter keeps only IN games.
- [x] selectRows with the Pre filter keeps only PRE, and with the Post filter only POST. Bye games
      show only when no filter is set.
- [x] The filter runs before dedup and limit, and limit still caps the result.
- [x] Clicking Live, Pre or Post in the slide header sets that filter and re-renders every section,
      pinned ones included.
- [x] Clicking the active button again clears the filter.
- [x] A section with zero rows because of the filter shows the filter-specific message.
- [x] The filter does not pause rotation, and it resets on setConfig.
- [x] The buttons render only when slide controls are active (two or more non-pinned sections).
- [x] README updated, snapshots updated, and npm run test:coverage stays at 100%.

## Seam

selectRows(section, states, ids, {liveFirst, filter}) for row behavior. For end-to-end behavior, a
click on the header button inside the SportScoreboardCard shadow root, following
test/index.slide.test.ts.

## Impact

- The header gets wider; a long section name may be squeezed on a narrow card.
- Header markup changes, so snapshots change. Tests that count .slide-btn or use first/last-child
  may break.
- Sort, dedup and limit semantics, card height, the blink tracker and stack mode are unaffected.

## Decisions

- Three buttons, one per state. The combined "future and done" filter is dropped.
- Labels are Live, Pre and Post.
- The filter is card-wide, not saved, and resets on reload and setConfig.

## Assumptions

- Clicking the active button clears the filter; there is no separate All button.
- The buttons are slide-mode only.
- Rotation keeps running while a filter is on.

## Revisions

- Filter buttons show glyphs instead of text: ● Live, ○ Pre, ✓ Post, with title and aria-label
  carrying the words (user asked for nice glyphs). Empty-state message keeps the words.
- Filter buttons become one joined segmented group (.filter-ctrls, styled like .slide-ctrls) placed
  left of the arrows inside .header-ctrls; the inner corners (last filter button and first arrow
  button) are square, outer corners rounded, so the two groups read as one progression bar (user
  request).
- Filter button symbols are drawn as CSS shapes (filled circle, ring, check) centred in the button,
  like the slide buttons, instead of font glyphs ●○✓ which sit off-centre; buttons have no text,
  classes live/pre/post, title and aria-label carry the words (user: circles not centred).
- Filter button order is Pre, Live, Post (game lifecycle, reads as progress); gap between the filter
  group and the arrow group shrinks from 4px to 2px (user request).
- Fourth filter button, a star (special teams only), placed last: order Pre, Live, Post, Star. It is
  one of four mutually exclusive choices, not combined with the state filters: when selected, every
  game involving a section.special_teams team shows regardless of state (BYE included if it has a
  valid state). Drawn as a CSS star, class special, title and aria-label Special, empty message 'No
  games match the Special filter.' (user request).
