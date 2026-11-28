import { CSS_VARS } from "./css-vars.js";
import type { LayoutConfig, SectionConfig } from "./types.js";
import { DEFAULT_LIMIT, DEFAULT_ROW_HEIGHT, DEFAULT_ROW_PADDING } from "./utils.js";

/** A pixel length ("34px") → its number; anything else (a bare number, rem, %, auto,
 *  undefined) → null, so callers fall back to their own default instead of a wrong number. */
export function asPx(v: string | undefined): number | null {
  const m = /^(\d+(?:\.\d+)?)px$/.exec((v ?? "").trim());
  return m ? Number(m[1]) : null;
}

/** Each row is row_height + padding above and below it — shared by the slide-mode
 *  min-height calc and `getCardSize` so the two can't drift out of sync. */
export function rowGeometryPx(
  row_height: string | undefined,
  row_padding: string | undefined
): number {
  return (asPx(row_height) ?? DEFAULT_ROW_HEIGHT) + 2 * (asPx(row_padding) ?? DEFAULT_ROW_PADDING);
}

export const isGroupSection = (s: SectionConfig | undefined): boolean =>
  typeof s?.group === "number";

/** Config indexes of each set of sections sharing a `group` number, for groups of two or
 *  more, in order of first appearance. A group of one has nothing to rotate. */
export function rotatingGroups(sections: SectionConfig[]): number[][] {
  const byGroup = new Map<number, number[]>();
  sections.forEach((s, i) => {
    if (isGroupSection(s))
      byGroup.set(s.group as number, [...(byGroup.get(s.group as number) ?? []), i]);
  });
  return [...byGroup.values()].filter((members) => members.length >= 2);
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Steps before every group is back where it started: the least common multiple of the
 *  group sizes, or 1 when nothing rotates. */
export function rotationLength(sections: SectionConfig[]): number {
  return rotatingGroups(sections).reduce(
    (len, members) => (len * members.length) / gcd(len, members.length),
    1
  );
}

const sectionRows = (s: SectionConfig): number =>
  1 + Math.max(Number(s.limit ?? DEFAULT_LIMIT), Number(s.preserved ?? 0));
const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);

/** Rows the card occupies: all sections stacked, or in carousel mode the always-visible
 *  sections plus the tallest member of each rotating group. */
export function cardRows(sections: SectionConfig[], carousel: boolean): number {
  if (!carousel) return sum(sections.map(sectionRows));
  const rotating = new Set(rotatingGroups(sections).flat());
  const fixed = sections.filter((_, i) => !rotating.has(i)).map(sectionRows);
  const groupHeights = rotatingGroups(sections).map((members) =>
    Math.max(...members.map((i) => sectionRows(sections[i] as SectionConfig)))
  );
  return sum(fixed) + sum(groupHeights);
}

/** Every CSS custom property plus `ha-card`'s own inline style that a layout config and
 *  the current carousel state produce, collapsed into one string — the single place
 *  config → inline style is computed, so it can't drift between `_render`'s own markup
 *  and a future caller. */
export function buildHaCardStyle(
  layout: LayoutConfig,
  sections: SectionConfig[],
  carousel: boolean
): string {
  const {
    height,
    team_width,
    logo_width,
    score_width,
    colon_width,
    row_height,
    row_padding,
    font_scale,
  } = layout;

  let slideMinH = "";
  if (carousel && !height && sections.length) {
    const slideH = rowGeometryPx(row_height, row_padding);
    const maxRows = cardRows(sections, carousel);
    slideMinH = `min-height:${maxRows * slideH}px;`;
  }

  const cssVars: Record<string, string | undefined> = {
    [CSS_VARS.teamWidth]: team_width,
    [CSS_VARS.logoWidth]: logo_width,
    [CSS_VARS.scoreWidth]: score_width,
    [CSS_VARS.colonWidth]: colon_width,
    [CSS_VARS.rowHeight]: row_height,
    [CSS_VARS.rowPadding]: row_padding,
    [CSS_VARS.fontScale]: font_scale != null && font_scale !== 1 ? String(font_scale) : undefined,
  };
  const varStr = Object.entries(cssVars)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}:${String(v)};`)
    .join("");

  const heightStyle = height
    ? `height:${String(height)};min-height:${String(height)};max-height:${String(height)};overflow:hidden;`
    : "";

  return `${slideMinH}${heightStyle}${varStr}`;
}

/** The section(s) currently visible, paired with their original config index: every
 *  section in stack mode, or in carousel mode the always-visible sections plus one member
 *  of each rotating group (`step` wrapped into that group's size), all in config order. */
export function resolveVisibleSections(
  sections: SectionConfig[],
  carousel: boolean,
  step: number
): Array<[number, SectionConfig]> {
  if (!carousel) return Array.from(sections.entries());
  const hidden = new Set(
    rotatingGroups(sections).flatMap((members) => {
      const current = members[((step % members.length) + members.length) % members.length];
      return members.filter((i) => i !== current);
    })
  );
  return Array.from(sections.entries()).filter(([i]) => !hidden.has(i));
}
