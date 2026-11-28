import { CSS_VARS } from "./css-vars.js";

export const CARD_STYLES = `
  :host { display: block; }

  ha-card {
    padding: 0 6px 2px;
    box-sizing: border-box;
    position: relative; /* anchor for .sc-version and #sc-debug */
    font-family: var(--paper-font-body1_-_font-family, sans-serif);
    color: #888; /* gray */
    font-size: calc(14px * var(${CSS_VARS.fontScale}, 1));
  }

  .section-header {
    color: var(${CSS_VARS.headerColor}, #2196F3); /* Material Blue */
    font-size: calc(15px * var(${CSS_VARS.fontScale}, 1));
    padding: 2px 0 2px 0;
    margin-top: 1px;
  }

  .section-header.has-controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    position: relative;
  }
  .section-title { flex: none; }
  /* card-level badge: pinned to the top-centre of the card so it shows even when
     no section renders, independent of the header layout */
  .sc-version {
    position: absolute;
    left: 50%;
    top: 3px;
    transform: translateX(-50%);
    z-index: 1;
    font-family: monospace;
    font-size: calc(9px * var(${CSS_VARS.fontScale}, 1));
    font-weight: normal;
    color: #888;
    white-space: nowrap;
    pointer-events: none;
  }
  .header-ctrls {
    --sc-btn-radius: calc(6px * var(${CSS_VARS.fontScale}, 1));
    display: inline-flex;
    align-items: center;
    gap: 0;
    flex: none;
  }
  .filter-ctrls + .slide-ctrls { margin-left: -1px; }
  .filter-ctrls, .slide-ctrls { display: inline-flex; align-items: center; gap: 0; flex: none; }
  /* grouped-pill treatment mirroring ha-planetary-solar-system-card's .nav
     buttons: translucent fill, 1px divider border, shared edges collapsed via
     a -1px margin (not flex gap, which forces every button's fractional
     font-scaled width to round to a whole device pixel — on a low-DPI
     display that rounding can land unevenly gap-to-gap, e.g. a visibly wider
     gap on one side; the collapsed shared border has no such leftover space
     to divide, so it can't drift), only the outer corners rounded. */
  .slide-btn {
    position: relative;
    box-sizing: border-box;
    cursor: pointer;
    color: #888;
    vertical-align: middle;
    background: color-mix(in srgb, currentColor 15%, transparent);
    border: 1px solid var(--divider-color, color-mix(in srgb, currentColor 25%, transparent));
    border-radius: 0;
    /* force monochrome text glyphs so the stop/resume icon obeys 'color'
       (grey while running, orange only when stopped) rather than falling
       back to a colour emoji */
    font-variant-emoji: text;
    font-size: calc(13px * var(${CSS_VARS.fontScale}, 1));
    line-height: 1;
    padding: 0;
    /* fixed box so the stop/resume shape swap never shifts the nav buttons */
    min-width: calc(20px * var(${CSS_VARS.fontScale}, 1));
    height: calc(18px * var(${CSS_VARS.fontScale}, 1));
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .slide-btn + .slide-btn { margin-left: -1px; }
  /* the stop / resume icons are drawn as CSS shapes, not font glyphs: square
     and triangle glyphs both position off the text baseline and how far off
     depends on the font, so a glyph never sits reliably centred. A pseudo-
     element is a flex child of the button and lands dead centre everywhere. */
  .slide-btn.toggle::before {
    content: "";
    background: currentColor;
    /* even box so it splits the (even) content box's leftover space equally on
       both axes — an odd size forces the browser to round one side further
       than the other, biasing the icon toward the bottom-right */
    width: calc(12px * var(${CSS_VARS.fontScale}, 1));
    height: calc(12px * var(${CSS_VARS.fontScale}, 1));
    border-radius: 1px;
  }
  .slide-btn.toggle.paused::before {
    border-radius: 0;
    clip-path: polygon(0 0, 100% 50%, 0 100%);
  }
  /* prev / next chevrons, also CSS shapes: a two-border corner rotated 45°.
     The box is flex-centred and rotation is about its centre, so the chevron
     stays centred — unlike a ❮/❯ glyph, whose size and vertical position ride
     the font metrics and differ from machine to machine. */
  .slide-btn.nav::before {
    content: "";
    width: calc(5px * var(${CSS_VARS.fontScale}, 1));
    height: calc(5px * var(${CSS_VARS.fontScale}, 1));
    border: 2px solid currentColor;
    border-left: 0;
    border-bottom: 0;
  }
  .slide-btn.nav.next::before { transform: rotate(45deg); margin-left: -1px; }
  .slide-btn.nav.prev::before { transform: rotate(-135deg); margin-right: -1px; }
  .slide-btn:hover { color: #ccc; background: color-mix(in srgb, currentColor 25%, transparent); z-index: 1; }
  .slide-btn:focus-visible { outline: 1px solid #2196F3; outline-offset: 1px; z-index: 1; }
  /* while paused the whole control group turns orange, not just the toggle */
  .slide-ctrls.paused .slide-btn {
    color: orange;
    border-color: color-mix(in srgb, currentColor 35%, transparent);
  }

  .filter-btn {
    position: relative;
    box-sizing: border-box;
    cursor: pointer;
    color: #888;
    vertical-align: middle;
    background: color-mix(in srgb, currentColor 15%, transparent);
    border: 1px solid var(--divider-color, color-mix(in srgb, currentColor 25%, transparent));
    border-radius: 0;
    font: inherit;
    line-height: 1;
    padding: 0;
    min-width: calc(20px * var(${CSS_VARS.fontScale}, 1));
    height: calc(18px * var(${CSS_VARS.fontScale}, 1));
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  /* live / pre / post symbols are CSS shapes, not glyphs, for the same reason as
     the slide buttons: a flex-centred pseudo-element sits dead centre, while a
     glyph rides the font metrics. Even-sized boxes so the browser rounds both
     axes equally. */
  .filter-btn::before { content: ""; }
  .filter-btn.live::before,
  .filter-btn.pre::before {
    box-sizing: border-box;
    width: calc(8px * var(${CSS_VARS.fontScale}, 1));
    height: calc(8px * var(${CSS_VARS.fontScale}, 1));
    border-radius: 50%;
  }
  .filter-btn.live::before { background: currentColor; }
  .filter-btn.pre::before { border: 2px solid currentColor; background: transparent; }
  /* check mark: a two-border corner rotated 45°; the offset moves its visual
     centre (not its box centre) to the middle of the button */
  .filter-btn.post::before {
    width: calc(4px * var(${CSS_VARS.fontScale}, 1));
    height: calc(8px * var(${CSS_VARS.fontScale}, 1));
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: translateY(-1px) rotate(45deg);
  }
  .filter-btn.special::before {
    width: calc(10px * var(${CSS_VARS.fontScale}, 1));
    height: calc(10px * var(${CSS_VARS.fontScale}, 1));
    background: currentColor;
    clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
  }
  .filter-btn + .filter-btn { margin-left: -1px; }
  .header-ctrls > :first-child > :first-child {
    border-top-left-radius: var(--sc-btn-radius);
    border-bottom-left-radius: var(--sc-btn-radius);
  }
  .header-ctrls > :last-child > :last-child {
    border-top-right-radius: var(--sc-btn-radius);
    border-bottom-right-radius: var(--sc-btn-radius);
  }
  .filter-btn:hover { color: #ccc; z-index: 1; }
  .filter-btn:focus-visible { outline: 1px solid #2196F3; outline-offset: 1px; z-index: 1; }
  .filter-btn.active { color: #2196F3; border-color: #2196F3; z-index: 1; }

  .game-row {
    display: flex;
    align-items: center;
    height: var(${CSS_VARS.rowHeight}, 28px);
    /* equal padding above and below every row, so the divider sits centred in
       the space: <pad> · row · <pad> · line · <pad> · row · <pad> · … */
    padding: var(${CSS_VARS.rowPadding}, 5px) 0;
    /* follow the active HA theme's divider (visible in light and dark, matches
       other cards); the rgba fallback covers the standalone / no-theme case */
    border-bottom: 1px solid var(--divider-color, rgba(255,255,255,0.04));
    gap: 0;
    position: relative;
  }

  .team-col {
    display: flex;
    flex-direction: column;
    justify-content: center;
    overflow: hidden;
    /* width and min-width share one var, so any configured team_width is honoured
       exactly (no hidden floor); long names truncate with an ellipsis instead */
    width: var(${CSS_VARS.teamWidth}, 99px);
    min-width: var(${CSS_VARS.teamWidth}, 99px);
  }
  .team-col-a { text-align: right; padding-right: 3px; }
  .team-col-b { text-align: left; padding-left: 3px; }

  .team-name {
    font-size: calc(13px * var(${CSS_VARS.fontScale}, 1));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.2;
  }
  .team-rank {
    font-size: calc(9px * var(${CSS_VARS.fontScale}, 1));
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
  }

  .logo {
    width: var(${CSS_VARS.logoWidth}, 30px);
    min-width: var(${CSS_VARS.logoWidth}, 30px);
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(${CSS_VARS.rowHeight}, 28px);
    overflow: hidden;
  }
  .logo-a { padding-right: 3px; }
  .logo-b { padding-left:  3px; }
  .logo img {
    width: var(${CSS_VARS.logoWidth}, 30px);
    height: var(${CSS_VARS.rowHeight}, 28px);
    object-fit: contain;
    display: block;
  }

  .score {
    width: var(${CSS_VARS.scoreWidth}, 34px);
    min-width: var(${CSS_VARS.scoreWidth}, 34px);
    font-size: calc(20px * var(${CSS_VARS.fontScale}, 1));
    font-weight: bold;
    height: var(${CSS_VARS.rowHeight}, 28px);
    display: flex;
    flex-direction: row;
    align-items: center;
    align-self: center;
  }
  .score-a { justify-content: flex-end; }
  .score-b { justify-content: flex-start; }

  .colon {
    width: var(${CSS_VARS.colonWidth}, 9px);
    min-width: var(${CSS_VARS.colonWidth}, 9px);
    font-size: calc(17px * var(${CSS_VARS.fontScale}, 1));
    font-weight: bold;
    text-align: center;
    height: var(${CSS_VARS.rowHeight}, 28px);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .tv {
    position: absolute;
    top: 2px;
    right: 2px;
    font-size: 0;
  }
  .tv-badge {
    font-size: calc(8px * var(${CSS_VARS.fontScale}, 1));
    font-weight: bold;
    color: white;
    border-radius: 3px;
    padding: 1px 2px;
    white-space: nowrap;
  }
  .tv-tooltip {
    position: relative;
    cursor: default;
  }
  .tv-tooltip::after {
    content: attr(data-tooltip);
    position: absolute;
    bottom: calc(100% + 4px);
    left: 50%;
    transform: translateX(-50%);
    background: #222;
    color: #fff;
    font-size: calc(10px * var(${CSS_VARS.fontScale}, 1));
    font-weight: bold;
    padding: 3px 6px;
    border-radius: 4px;
    white-space: pre-wrap;
    width: max-content;
    max-width: 300px;
    text-align: left;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.15s;
    z-index: 10;
  }
  .tv-tooltip:hover::after {
    opacity: 1;
  }

  .message {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    font-size: calc(13px * var(${CSS_VARS.fontScale}, 1));
    font-weight: bold;
    line-height: 1.1;
    padding-left: 4px;
  }
  /* the row has a fixed height, so a long line must never wrap onto a second one:
     cut it with an ellipsis instead. The tooltip variant keeps overflow visible (its
     ::after bubble would be clipped) and ellipsises the inner .msg-text instead. */
  .message > span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .message > .tv-tooltip {
    overflow: visible;
  }
  .msg-text {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .msg-sub {
    font-size: calc(10px * var(${CSS_VARS.fontScale}, 1));
    font-weight: normal;
    color: #666; /* dimgray */
    line-height: 1.1;
  }

  .empty {
    padding: 8px 4px;
    font-size: calc(13px * var(${CSS_VARS.fontScale}, 1));
    color: #555; /* dark gray */
  }

  @keyframes score-flash {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }
  /* the animation targets the digits only (.score-value), not the .score cell
     itself — the cell's own inline background must stay solid, or the fade
     reads as the background flashing rather than the number that changed */
  .score-fresh .score-value {
    animation: score-flash 0.25s ease-in-out 4; /* 4 blinks inside the fixed 1s BLINK_MS window */
  }
  @media (prefers-reduced-motion: reduce) {
    .score-fresh .score-value {
      animation: none;
    }
  }
`;
