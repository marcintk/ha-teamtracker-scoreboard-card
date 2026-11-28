import { render } from "lit";
import { describe, expect, it, vi } from "vitest";
import { Carousel, prefersReducedMotion } from "../src/carousel.js";
import type { SectionConfig } from "../src/types.js";
import { useFakeTimers } from "./helpers.js";

describe("Carousel", () => {
  useFakeTimers();

  it("advances on the slide timer, wraps on step(-1), and pauses", () => {
    const onChange = vi.fn();
    const c = new Carousel(onChange, () => false);
    const sections: SectionConfig[] = [
      { name: "a", group: 1 },
      { name: "b", group: 1 },
      { name: "c", group: 1 },
    ];
    c.configure({ slide_sec: 10, sections });
    expect(c.active).toBe(true);
    expect(c.index).toBe(0);
    expect(c.paused).toBe(false);

    c.sync();
    vi.advanceTimersByTime(10_000);
    expect(c.index).toBe(1);
    expect(onChange).toHaveBeenCalledTimes(1);

    c.step(-1);
    expect(c.index).toBe(0);
    expect(c.paused).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(30_000);
    expect(c.index).toBe(0);
  });

  const secs = (n: number): SectionConfig[] =>
    Array.from({ length: n }, (_, i) => ({ name: `s${i}`, group: 1 }));
  const make = (cfg: Parameters<Carousel["configure"]>[0], reduced = false) => {
    const onChange = vi.fn();
    const c = new Carousel(onChange, () => reduced);
    c.configure(cfg);
    return { c, onChange };
  };

  it("arms no timer for a single slide or sections without a slide", () => {
    make({ sections: secs(1) }).c.sync();
    expect(vi.getTimerCount()).toBe(0);
    const { c } = make({ sections: [{ name: "a" }, { name: "b" }] });
    c.sync();
    expect(c.active).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("sync is idempotent while running and stop halts ticks", () => {
    const { c, onChange } = make({ slide_sec: 10, sections: secs(2) });
    c.sync();
    vi.advanceTimersByTime(6000);
    c.sync();
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(4000);
    expect(onChange).toHaveBeenCalledTimes(1);
    c.stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(60_000);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("sync stops a running timer once paused", () => {
    const { c } = make({ sections: secs(2) });
    c.sync();
    c.toggle();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("falls back to 45s for a missing, zero or negative slide_sec", () => {
    for (const slide_sec of [undefined, 0, -5]) {
      const { c, onChange } = make({ slide_sec, sections: secs(2) });
      c.sync();
      vi.advanceTimersByTime(44_999);
      expect(onChange).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(onChange).toHaveBeenCalledTimes(1);
      c.stop();
    }
  });

  it("starts paused under reduced motion, and toggle resumes and syncs before onChange", () => {
    const onChange = vi.fn();
    const c = new Carousel(
      () => onChange(vi.getTimerCount()),
      () => true
    );
    c.configure({ sections: secs(2) });
    c.sync();
    expect(c.paused).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    c.toggle();
    expect(c.paused).toBe(false);
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("step wraps forward and is a no-op below two sections", () => {
    const { c, onChange } = make({ sections: secs(2) });
    c.step(1);
    c.step(1);
    expect(c.index).toBe(0);
    const one = make({ sections: secs(1) });
    one.c.step(1);
    expect(one.c.paused).toBe(false);
    expect(one.onChange).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("configure(null) zeroes the count and resets index", () => {
    const { c } = make({ sections: secs(3) });
    c.step(1);
    c.configure(null);
    expect(c.active).toBe(false);
    expect(c.index).toBe(0);
  });

  it("controls() has filter buttons but no slide controls when inactive, and both when active", () => {
    const off = make({ sections: secs(1) });
    const host = document.createElement("div");
    render(off.c.controls(), host);
    expect(host.querySelector(".slide-btn")).toBeNull();
    expect(host.querySelector(".slide-ctrls")).toBeNull();
    expect(host.querySelectorAll(".filter-btn")).toHaveLength(4);

    const { c, onChange } = make({ sections: secs(3) });
    render(c.controls(), host);
    const btns = host.querySelectorAll<HTMLButtonElement>(".slide-btn");
    expect(btns).toHaveLength(3);
    btns[2]?.click();
    expect(c.index).toBe(1);
    btns[0]?.click();
    expect(c.index).toBe(0);
    btns[1]?.click();
    expect(c.paused).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(3);
    render(c.controls(), host);
    expect(host.querySelector(".slide-ctrls")?.classList.contains("paused")).toBe(false);
  });

  it("show_buttons: false renders no controls and keeps rotation unpaused under reduced motion", () => {
    const { c } = make({ sections: secs(3), show_buttons: false }, true);
    const host = document.createElement("div");
    render(c.controls(), host);
    expect(host.querySelector("button")).toBeNull();
    expect(c.paused).toBe(false);
  });

  it("controls() renders the paused state with a resume button", () => {
    const { c } = make({ sections: secs(3) }, true);
    const host = document.createElement("div");
    render(c.controls(), host);
    expect(host.querySelector(".slide-ctrls")?.classList.contains("paused")).toBe(true);
    expect(host.querySelector(".toggle.paused")?.getAttribute("aria-label")).toBe(
      "Resume rotation"
    );
  });

  it("prefersReducedMotion reads matchMedia, tolerating it being absent or empty", () => {
    const orig = window.matchMedia;
    const set = (fn: unknown) => {
      window.matchMedia = fn as typeof window.matchMedia;
    };
    try {
      set(undefined);
      expect(prefersReducedMotion()).toBe(false);
      set(() => undefined);
      expect(prefersReducedMotion()).toBe(false);
      set(() => ({ matches: false }));
      expect(prefersReducedMotion()).toBe(false);
      set(() => ({ matches: true }));
      expect(prefersReducedMotion()).toBe(true);
      // default reducedMotion dependency is prefersReducedMotion
      const c = new Carousel(() => {});
      c.configure({ sections: secs(2) });
      expect(c.paused).toBe(true);
    } finally {
      set(orig);
    }
  });

  it("is unpaused before configure", () => {
    expect(
      new Carousel(
        () => {},
        () => false
      ).paused
    ).toBe(false);
  });

  it("rotates only when a group has two or more sections", () => {
    const loneGroups = [{ name: "a" }, { name: "b", group: 1 }, { name: "c", group: 2 }];
    expect(make({ sections: loneGroups }).c.active).toBe(false);
    const sharedGroup = [{ name: "a" }, { name: "b", group: 1 }, { name: "c", group: 1 }];
    expect(make({ sections: sharedGroup }).c.active).toBe(true);
  });

  it("wraps after the least common multiple of the group sizes", () => {
    const twoGroups = [
      { name: "a", group: 1 },
      { name: "b", group: 1 },
      { name: "c", group: 2 },
      { name: "d", group: 2 },
      { name: "e", group: 2 },
    ];
    const { c } = make({ sections: twoGroups });
    for (let i = 0; i < 6; i++) c.step(1);
    expect(c.index).toBe(0);
    c.step(1);
    expect(c.index).toBe(1);
  });

  it("falls back to 45s for a non-numeric slide_sec", () => {
    const { c, onChange } = make({
      slide_sec: "5" as unknown as number,
      sections: secs(2),
    });
    c.sync();
    vi.advanceTimersByTime(5000);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("configure stops a running timer", () => {
    const { c } = make({ sections: secs(2) });
    c.sync();
    expect(vi.getTimerCount()).toBe(1);
    c.configure({ sections: secs(2) });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("step stops a running timer immediately", () => {
    const { c } = make({ sections: secs(3) });
    c.sync();
    c.step(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("controls() buttons carry nav prev/next classes", () => {
    const { c } = make({ sections: secs(3) });
    const host = document.createElement("div");
    render(c.controls(), host);
    const btns = host.querySelectorAll(".slide-btn");
    expect(btns[0]?.classList.contains("nav")).toBe(true);
    expect(btns[0]?.classList.contains("prev")).toBe(true);
    expect(btns[2]?.classList.contains("nav")).toBe(true);
    expect(btns[2]?.classList.contains("next")).toBe(true);
  });

  it("toggleFilter sets, switches and clears stateFilter, notifies, and does not pause", () => {
    const { c, onChange } = make({ sections: secs(3) });
    expect(c.stateFilter).toBeUndefined();
    c.toggleFilter("IN");
    expect(c.stateFilter).toBe("IN");
    c.toggleFilter("POST");
    expect(c.stateFilter).toBe("POST");
    c.toggleFilter("POST");
    expect(c.stateFilter).toBeUndefined();
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(c.paused).toBe(false);
  });

  it("keeps the rotation timer running when a filter is toggled", () => {
    const { c } = make({ slide_sec: 10, sections: secs(3) });
    c.sync();
    vi.advanceTimersByTime(9_000);
    c.toggleFilter("PRE");
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(1_000);
    expect(c.index).toBe(1);
    expect(c.stateFilter).toBe("PRE");
  });

  it("controls() marks only the active filter button", () => {
    const { c } = make({ sections: secs(3) });
    const host = document.createElement("div");
    render(c.controls(), host);
    const btns = () => [...host.querySelectorAll<HTMLButtonElement>(".filter-btn")];
    expect(btns().some((b) => b.classList.contains("active"))).toBe(false);
    c.toggleFilter("IN");
    render(c.controls(), host);
    const active = btns().filter((b) => b.classList.contains("active"));
    expect(active).toHaveLength(1);
    expect(active[0]?.getAttribute("aria-pressed")).toBe("true");
  });

  it("configure clears the filter", () => {
    const { c } = make({ sections: secs(3) });
    c.toggleFilter("IN");
    c.configure({ sections: secs(3) });
    expect(c.stateFilter).toBeUndefined();
  });
});
