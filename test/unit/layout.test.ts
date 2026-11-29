import { describe, expect, it } from "vitest";
import {
  asPx,
  buildHaCardStyle,
  cardRows,
  resolveVisibleSections,
  rotatingGroups,
  rotationLength,
  rowGeometryPx,
} from "../../src/layout.js";
import type { SectionConfig } from "../../src/types.js";

describe("buildHaCardStyle", () => {
  it("omits min-height in carousel mode when there are no sections", () => {
    const style = buildHaCardStyle({}, [], true);
    expect(style).not.toContain("min-height");
  });

  it("sets min-height from the widest section's row count in carousel mode", () => {
    const sections = [{ limit: 2 }, { limit: 5 }] as SectionConfig[];
    const style = buildHaCardStyle({}, sections, true);
    expect(style).toContain("min-height:");
  });
});

describe("grouped sections", () => {
  const secs = [
    { name: "A", limit: 2 },
    { name: "B", limit: 5, group: 1 },
    { name: "C", limit: 8, group: 1 },
  ] as SectionConfig[];

  it("cardRows adds ungrouped rows to the tallest member of each group in carousel mode", () => {
    expect(cardRows(secs, true)).toBe(3 + 9);
    const twoGroups = [
      { limit: 2 },
      { limit: 3, group: 1 },
      { limit: 4, group: 1 },
      { limit: 6, group: 2 },
      { limit: 1, group: 2 },
    ] as SectionConfig[];
    expect(cardRows(twoGroups, true)).toBe(3 + 5 + 7);
  });

  it("cardRows still stacks everything when not in carousel mode", () => {
    expect(cardRows(secs, false)).toBe(3 + 6 + 9);
  });

  it("rotatingGroups lists groups of two or more by first appearance, ignoring lone groups", () => {
    const grouped = [
      {},
      { group: 3 },
      { group: 1 },
      { group: 3 },
      { group: 2 },
      { group: 1 },
    ] as SectionConfig[];
    expect(rotatingGroups(grouped)).toEqual([
      [1, 3],
      [2, 5],
    ]);
  });

  it("rotationLength is the least common multiple of the group sizes, 1 with no group", () => {
    expect(rotationLength([{}, { group: 1 }] as SectionConfig[])).toBe(1);
    const sizes = [1, 1, 2, 2, 2].map((group) => ({ group })) as SectionConfig[];
    expect(rotationLength(sizes)).toBe(6);
  });

  it("resolveVisibleSections shows one member per group, wrapping each group by its own size", () => {
    const grouped = [
      { name: "P" },
      { name: "A", group: 1 },
      { name: "B", group: 1 },
      { name: "C", group: 2 },
      { name: "D", group: 2 },
      { name: "E", group: 2 },
    ] as SectionConfig[];
    const at = (step: number) => resolveVisibleSections(grouped, true, step).map(([i]) => i);
    expect(at(0)).toEqual([0, 1, 3]);
    expect(at(1)).toEqual([0, 2, 4]);
    expect(at(2)).toEqual([0, 1, 5]);
    expect(at(-1)).toEqual([0, 2, 5]);
  });

  it("resolveVisibleSections keeps ungrouped sections and rotates a group, in config order", () => {
    expect(resolveVisibleSections(secs, true, 0)).toEqual([
      [0, secs[0]],
      [1, secs[1]],
    ]);
    expect(resolveVisibleSections(secs, true, 1)).toEqual([
      [0, secs[0]],
      [2, secs[2]],
    ]);
    expect(resolveVisibleSections(secs, true, -1)).toEqual([
      [0, secs[0]],
      [2, secs[2]],
    ]);
  });

  it("resolveVisibleSections lists everything when not in carousel mode", () => {
    expect(resolveVisibleSections(secs, false, 1)).toHaveLength(3);
  });
});

describe("cardRows with preserved", () => {
  it("reserves max(limit, preserved) per section", () => {
    expect(cardRows([{ limit: 3, preserved: 6 }], false)).toBe(7);
    expect(cardRows([{ limit: 8, preserved: 2 }], false)).toBe(9);
  });

  it("uses preserved when picking the tallest rotating section", () => {
    const sections = [
      { limit: 5, group: 1 },
      { limit: 2, preserved: 9, group: 1 },
    ] as SectionConfig[];
    expect(cardRows(sections, true)).toBe(10);
  });
});

describe("cardRows", () => {
  it("coerces a quoted limit", () => {
    expect(cardRows([{ limit: "5" as unknown as number }], false)).toBe(6);
  });

  const sections = [
    { limit: 3, group: 1 },
    { limit: 5, group: 1 },
    { group: 2 },
  ] as SectionConfig[];

  it("sums header + limit rows per section in stack mode", () => {
    expect(cardRows(sections, false)).toBe(21);
  });

  it("adds the tallest member of each group to the ungrouped rows in carousel mode", () => {
    expect(cardRows(sections, true)).toBe(11 + 6);
  });

  it("returns 0 for no sections in both modes", () => {
    expect(cardRows([], false)).toBe(0);
    expect(cardRows([], true)).toBe(0);
  });
});

describe("buildHaCardStyle vars and height", () => {
  it("emits css vars, height clamp, and skips font_scale 1", () => {
    const style = buildHaCardStyle(
      { team_width: "5px", height: "100px", font_scale: 1 },
      [],
      false
    );
    expect(style).toContain("height:100px;min-height:100px;max-height:100px;overflow:hidden;");
    expect(style).toContain("5px;");
    expect(style).not.toContain("font");
  });

  it("emits font_scale when not 1 and computes slide min-height", () => {
    const style = buildHaCardStyle(
      { font_scale: 1.5, row_height: "10px", row_padding: "2px" },
      [{ limit: 1 }] as SectionConfig[],
      true
    );
    expect(style).toContain("min-height:28px;");
    expect(style).toContain("1.5;");
  });
});

describe("asPx / rowGeometryPx", () => {
  it("parses px and rejects others", () => {
    expect(asPx("34px")).toBe(34);
    expect(asPx("2rem")).toBeNull();
    expect(asPx(undefined)).toBeNull();
  });

  it("uses px values or defaults", () => {
    expect(rowGeometryPx("10px", "2px")).toBe(14);
    expect(rowGeometryPx(undefined, undefined)).toBeGreaterThan(0);
  });
});

describe("resolveVisibleSections", () => {
  const secs = [
    { limit: 1, group: 1 },
    { limit: 2, group: 1 },
    { limit: 3, group: 1 },
  ] as SectionConfig[];

  it("returns all sections with indexes in stack mode", () => {
    expect(resolveVisibleSections(secs, false, 5)).toEqual([
      [0, secs[0]],
      [1, secs[1]],
      [2, secs[2]],
    ]);
  });

  it("wraps the step in carousel mode, including negatives", () => {
    expect(resolveVisibleSections(secs, true, 4)).toEqual([[1, secs[1]]]);
    expect(resolveVisibleSections(secs, true, -1)).toEqual([[2, secs[2]]]);
  });
});

describe("mutation-hardening", () => {
  it("asPx is strict about anchors, whitespace and decimals", () => {
    expect(asPx("a34px")).toBeNull();
    expect(asPx("34pxx")).toBeNull();
    expect(asPx(" 34px ")).toBe(34);
    expect(asPx("1.5px")).toBe(1.5);
    expect(asPx("1.55px")).toBe(1.55);
    expect(asPx("1.px")).toBeNull();
  });

  it("cardRows excludes pinned sections from the rotating max", () => {
    const sections = [
      { limit: 10 },
      { limit: 2, group: 1 },
      { limit: 7, group: 1 },
    ] as SectionConfig[];
    expect(cardRows(sections, true)).toBe(11 + 8);
  });

  it("buildHaCardStyle yields an empty string with nothing to emit", () => {
    expect(buildHaCardStyle({}, [], false)).toBe("");
    expect(buildHaCardStyle({}, [{ limit: 1 }] as SectionConfig[], false)).toBe("");
    expect(buildHaCardStyle({ font_scale: 1 }, [], false)).toBe("");
  });

  it("buildHaCardStyle skips slide min-height when height is set", () => {
    expect(buildHaCardStyle({ height: "50px" }, [{ limit: 1 }] as SectionConfig[], true)).toBe(
      "height:50px;min-height:50px;max-height:50px;overflow:hidden;"
    );
  });

  it("buildHaCardStyle joins multiple vars with no separator", () => {
    const style = buildHaCardStyle({ team_width: "5px", logo_width: "6px" }, [], false);
    expect(style).toBe("--ttsc-team-width:5px;--ttsc-logo-width:6px;");
  });
});
