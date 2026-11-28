export type GameState = "PRE" | "IN" | "POST" | "BYE";

export type StateFilter = Exclude<GameState, "BYE"> | "SPECIAL";

// Per-game score-blink timestamps, keyed by each side's own team_abbr (falling back to
// the literal "team"/"opponent" when a sensor has no team_abbr) rather than by whichever
// sensor currently wins game-key.ts's identity resolution — a game's two sibling sensors
// can flip which one is "displayed" between renders, so keying by the raw survivor id
// would let a blink armed on the other sensor silently vanish. A key is present only
// while its own blink window is still open, so sides blink independently of each other.
export type ScoreBlinkEntry = Record<string, number>;

export interface GameAttr {
  state?: string;
  season?: string;
  date?: string;
  team_homeaway?: "home" | "away";
  team_abbr?: string;
  team_name?: string;
  team_long_name?: string;
  team_score?: string | number;
  team_winner?: boolean;
  team_record?: string;
  team_logo?: string;
  team_rank?: string | number;
  opponent_abbr?: string;
  opponent_name?: string;
  opponent_long_name?: string;
  opponent_score?: string | number;
  opponent_winner?: boolean;
  opponent_record?: string;
  opponent_logo?: string;
  opponent_rank?: string | number;
  kickoff_in?: string;
  tv_network?: string;
  location?: string;
  odds?: string;
  clock?: string;
  last_play?: string;
  series_summary?: string;
  [key: string]: unknown;
}

export interface HassEntity {
  state: string;
  attributes: GameAttr;
}

export type HassStates = Record<string, HassEntity>;

export interface HomeAssistant {
  states: HassStates;
}

export interface SectionConfig {
  name?: string;
  prefix?: string;
  /** explicit entity id list; when set, takes precedence over `prefix` */
  entities?: string[];
  limit?: number;
  /** sections sharing a `group` number take turns in one spot, one at a time; no `group` = always visible */
  group?: number;
  /** always reserve vertical space for at least this many rows, even with fewer games (default none) */
  preserved?: number;
  special_teams?: string[];
  /** blink the previous score once before revealing a new one; on unless literally `false` */
  score_blink?: boolean;
}

export interface ColorsConfig {
  header?: string;
  name_default?: string;
  score_winner?: string;
  score_loser?: string;
  live?: string;
  score_leading?: string;
  name_leading?: string;
  name_winner?: string;
  name_special?: string;
}

/** Card-level size / spacing / text-scale knobs, grouped like `colors`. */
export interface LayoutConfig {
  /** outer card height (any CSS length); omit to fit content */
  height?: string;
  /** team-name column width; one CSS length applied to both sides */
  team_width?: string;
  logo_width?: string;
  score_width?: string;
  colon_width?: string;
  row_height?: string;
  /** padding above AND below every game row (CSS length; default 5px) */
  row_padding?: string;
  /** uniform multiplier over every font-size; 1 = baseline */
  font_scale?: number;
}

export interface SortItem {
  entityId: string;
  teamName?: string;
  special?: boolean;
  key?: number;
  /** the discarded duplicate sensor for this game was also in special_teams — see
   *  sorting.ts's deduplicate() for why this can't just be derived from `special`. */
  opponentSpecial?: boolean;
}

/** Which team attribute is shown as each side's name. */
export type NameFormat = "name" | "long_name" | "abbr";

export interface CardConfig {
  sections?: SectionConfig[];
  /** pin live (IN) games above the rest of each section; default `false` (oldest → newest) */
  live_first?: boolean;
  /** size / spacing / text-scale knobs */
  layout?: LayoutConfig;
  colors?: ColorsConfig;
  /** color the leading (IN) / winning (POST) team's name; on by default, `false` leaves both names plain */
  highlight_winner?: boolean;
  debug?: boolean;
  show_version?: boolean;
  /** throttle delay (seconds) before rendering after an event (default 5; `0` = render at once) */
  lazy_refresh?: number;
  fixed_refresh?: number;
  /** seconds per turn while a `section.group` number is shared by two or more sections (default 45; ≤0 falls back to 45) */
  slide_sec?: number;
  /** show the filter and slide-control buttons in the first visible section header (default true; `false` hides them all and rotation runs unpaused) */
  show_buttons?: boolean;
  /** characters shown in the TV-network badge before the `>` overflow marker (default 4; `0` hides the badge) */
  tv_badge?: number;
  /** team-name attribute shown on both sides: `name` (default), `long_name` or `abbr`; falls back to `name` when empty */
  name_format?: NameFormat;
}
